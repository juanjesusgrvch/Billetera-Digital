import { db } from "./firebase";
import {
  collection,
  doc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  increment,
  writeBatch,
  getDoc,
  setDoc,
  where,
  limit,
  getDocs,
  runTransaction,
} from "firebase/firestore";
import { Transaction, Account } from "../types";

// -------------------------
// Helpers
// -------------------------
const nowIso = () => new Date().toISOString();

const sanitizeAmount = (n: any) => {
  const v = Number(n);
  return Number.isFinite(v) ? v : 0;
};

// -------------------------
// TRANSACCIONES
// -------------------------
export const subscribeToTransactions = (userId: string, callback: (transactions: Transaction[]) => void) => {
  const q = query(collection(db, "users", userId, "transactions"), orderBy("date", "desc"));
  return onSnapshot(q, (snapshot) => {
    const transactions = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Transaction[];
    callback(transactions);
  });
};

export const addTransaction = async (userId: string, transaction: Omit<Transaction, "id">) => {
  const amount = sanitizeAmount(transaction.amount);
  if (amount <= 0) throw new Error("El monto debe ser mayor a 0.");

  const cleanTransaction: any = { ...transaction, amount };
  if (cleanTransaction.toAccountId === undefined) delete cleanTransaction.toAccountId;

  const originRef = doc(db, "users", userId, "accounts", transaction.accountId);

  await runTransaction(db, async (tx) => {
    const originSnap = await tx.get(originRef);
    if (!originSnap.exists()) throw new Error("La cuenta origen no existe.");

    const originData = originSnap.data() as any;
    const originBalance = sanitizeAmount(originData.balance);

    // ✅ Transfer: validar saldo suficiente (no permitir negativo)
    if (transaction.type === "transfer") {
      if (!transaction.toAccountId) throw new Error("Falta cuenta destino.");
      if (transaction.toAccountId === transaction.accountId) throw new Error("La cuenta destino debe ser distinta.");

      if (originBalance < amount) {
        throw new Error("Saldo insuficiente en la cuenta origen para realizar la transferencia.");
      }

      const destRef = doc(db, "users", userId, "accounts", transaction.toAccountId);
      const destSnap = await tx.get(destRef);
      if (!destSnap.exists()) throw new Error("La cuenta destino no existe.");

      // crear transacción
      const transRef = doc(collection(db, "users", userId, "transactions"));
      tx.set(transRef, cleanTransaction);

      // mover saldos
      tx.update(originRef, { balance: increment(-amount) });
      tx.update(destRef, { balance: increment(amount) });
      return;
    }

    // income/expense: comportamiento actual
    const transRef = doc(collection(db, "users", userId, "transactions"));
    tx.set(transRef, cleanTransaction);

    if (transaction.type === "income") {
      tx.update(originRef, { balance: increment(amount) });
    } else if (transaction.type === "expense") {
      tx.update(originRef, { balance: increment(-amount) });
    }
  });
};

export const deleteTransaction = async (userId: string, transaction: Transaction) => {
  const batch = writeBatch(db);

  const transRef = doc(db, "users", userId, "transactions", transaction.id);
  batch.delete(transRef);

  const accountRef = doc(db, "users", userId, "accounts", transaction.accountId);
  const amount = sanitizeAmount(transaction.amount);

  if (transaction.type === "income") {
    batch.update(accountRef, { balance: increment(-amount) });
  } else if (transaction.type === "expense") {
    batch.update(accountRef, { balance: increment(amount) });
  } else if (transaction.type === "transfer" && transaction.toAccountId) {
    const destRef = doc(db, "users", userId, "accounts", transaction.toAccountId);
    batch.update(accountRef, { balance: increment(amount) });
    batch.update(destRef, { balance: increment(-amount) });
  }

  await batch.commit();
};

export const updateTransaction = async (userId: string, oldTrans: Transaction, newTrans: Omit<Transaction, "id">) => {
  await deleteTransaction(userId, oldTrans);
  await addTransaction(userId, newTrans);
};

// -------------------------
// CUENTAS
// -------------------------
export const subscribeToAccounts = (userId: string, callback: (accounts: Account[]) => void) => {
  const colRef = collection(db, "users", userId, "accounts");
  return onSnapshot(colRef, (snapshot) => {
    const accounts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Account[];
    callback(accounts);
  });
};

/**
 * ✅ Crear cuenta:
 * - Nunca permite balance negativo
 * - Si balance inicial > 0: lo registra como un INGRESO ("Saldo inicial") y el balance se obtiene de esa transacción
 */
export const saveAccount = async (userId: string, account: Omit<Account, "id">) => {
  const initial = Math.max(0, sanitizeAmount(account.balance));

  const accRef = doc(collection(db, "users", userId, "accounts"));
  const batch = writeBatch(db);

  batch.set(accRef, { name: account.name, type: account.type, balance: 0 });

  if (initial > 0) {
    const transRef = doc(collection(db, "users", userId, "transactions"));
    const t: Omit<Transaction, "id"> = {
      amount: initial,
      category: "Saldo inicial",
      date: nowIso(),
      type: "income",
      accountId: accRef.id,
      notes: "Saldo inicial de la cuenta",
    };
    batch.set(transRef, t);
    batch.update(accRef, { balance: increment(initial) });
  }

  await batch.commit();
};

/**
 * ✅ Editar cuenta:
 * - name/type se actualizan normal
 * - balance se interpreta como objetivo >= 0 y genera "Ajuste de saldo"
 */
export const updateAccount = async (userId: string, accountId: string, data: Partial<Account>) => {
  const accRef = doc(db, "users", userId, "accounts", accountId);
  const currentSnap = await getDoc(accRef);
  if (!currentSnap.exists()) return;

  const current = currentSnap.data() as any;
  const currentBalance = sanitizeAmount(current.balance);

  const updates: any = { ...data };
  delete updates.id;

  const batch = writeBatch(db);

  if (updates.name !== undefined) batch.update(accRef, { name: updates.name });
  if (updates.type !== undefined) batch.update(accRef, { type: updates.type });

  if (updates.balance !== undefined) {
    const target = Math.max(0, sanitizeAmount(updates.balance));
    const delta = target - currentBalance;

    if (delta !== 0) {
      const transRef = doc(collection(db, "users", userId, "transactions"));
      const adjustment: Omit<Transaction, "id"> =
        delta > 0
          ? {
              amount: delta,
              category: "Ajuste de saldo",
              date: nowIso(),
              type: "income",
              accountId,
              notes: "Ajuste manual de saldo (suba)",
            }
          : {
              amount: Math.abs(delta),
              category: "Ajuste de saldo",
              date: nowIso(),
              type: "expense",
              accountId,
              notes: "Ajuste manual de saldo (baja)",
            };

      batch.set(transRef, adjustment);
      batch.update(accRef, { balance: increment(delta) });
    }
  }

  await batch.commit();
};

/**
 * ✅ Cuentas por defecto (sin duplicar)
 */
export const ensureDefaultAccounts = async (userId: string) => {
  const defaults: Array<{ id: string; name: string; type: Account["type"]; balance: number }> = [
    { id: "bank", name: "BANCO", type: "bank", balance: 0 },
    { id: "cash", name: "EFECTIVO", type: "cash", balance: 0 },
    { id: "credit", name: "TARJETA DE CREDITO", type: "credit", balance: 0 },
  ];

  const batch = writeBatch(db);
  let needsCommit = false;

  for (const acc of defaults) {
    const ref = doc(db, "users", userId, "accounts", acc.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      batch.set(ref, acc);
      needsCommit = true;
    }
  }

  if (needsCommit) await batch.commit();
};

/**
 * ✅ Borrar cuenta:
 * - No permite borrar si balance != 0
 * - No permite borrar si existen transacciones asociadas
 */
export const deleteAccount = async (userId: string, accountId: string) => {
  const accRef = doc(db, "users", userId, "accounts", accountId);
  const snap = await getDoc(accRef);
  if (!snap.exists()) return;

  const acc = snap.data() as any;
  const bal = sanitizeAmount(acc.balance);

  if (bal !== 0) {
    throw new Error("No se puede borrar una cuenta con saldo distinto de 0.");
  }

  const txCol = collection(db, "users", userId, "transactions");
  const q1 = query(txCol, where("accountId", "==", accountId), limit(1));
  const q2 = query(txCol, where("toAccountId", "==", accountId), limit(1));

  const [s1, s2] = await Promise.all([getDocs(q1), getDocs(q2)]);
  if (!s1.empty || !s2.empty) {
    throw new Error("No se puede borrar una cuenta con movimientos. Primero eliminá/trasladá esos movimientos.");
  }

  await deleteDoc(accRef);
};
