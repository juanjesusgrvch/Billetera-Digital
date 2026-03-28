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
import { updateProfile, User } from "firebase/auth";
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
  Object.keys(cleanTransaction).forEach((key) => {
    if (cleanTransaction[key] === undefined) {
      delete cleanTransaction[key];
    }
  });

  const originRef = doc(db, "users", userId, "accounts", transaction.accountId);

  await runTransaction(db, async (tx) => {
    const originSnap = await tx.get(originRef);
    if (!originSnap.exists()) throw new Error("La cuenta origen no existe.");

    const originData = originSnap.data() as any;
    const originBalance = sanitizeAmount(originData.balance);

    if (transaction.type === "transfer") {
      if (!transaction.toAccountId) throw new Error("Falta cuenta destino.");
      if (transaction.toAccountId === transaction.accountId) throw new Error("La cuenta destino debe ser distinta.");

      if (originBalance < amount) {
        throw new Error("Saldo insuficiente en la cuenta origen para realizar la transferencia.");
      }

      const destRef = doc(db, "users", userId, "accounts", transaction.toAccountId);
      const destSnap = await tx.get(destRef);
      if (!destSnap.exists()) throw new Error("La cuenta destino no existe.");

      const transRef = doc(collection(db, "users", userId, "transactions"));
      tx.set(transRef, cleanTransaction);

      tx.update(originRef, { balance: increment(-amount) });
      tx.update(destRef, { balance: increment(amount) });
      return;
    }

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

export const updateAccount = async (userId: string, accountId: string, data: Partial<Account>) => {
  const accRef = doc(db, "users", userId, "accounts", accountId);
  const currentSnap = await getDoc(accRef);
  if (!currentSnap.exists()) return;

  const current = currentSnap.data() as any;
  const currentBalance = sanitizeAmount(current.balance);

  const updates: any = { ...data };
  delete updates.id;
  
  Object.keys(updates).forEach(key => updates[key] === undefined && delete updates[key]);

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

// -------------------------
// ONBOARDING & RESET
// -------------------------

/**
 * ✅ ONBOARDING: Guardado Masivo Inicial
 * - Actualiza el nombre del usuario en Firebase Auth.
 * - Crea todas las cuentas personalizadas en Batch.
 * - Crea los movimientos de saldo inicial para esas cuentas.
 */
export const saveOnboardingData = async (
  user: User,
  newName: string,
  initialAccounts: Array<{ name: string; type: Account["type"]; balance: number }>
) => {
  const batch = writeBatch(db);

  // 1. Actualizar DisplayName si cambió
  if (newName && newName !== user.displayName) {
    await updateProfile(user, { displayName: newName });
  }

  // 2. Crear cuentas y sus saldos iniciales
  for (const acc of initialAccounts) {
    const accRef = doc(collection(db, "users", user.uid, "accounts"));
    const initialBalance = Math.max(0, Number(acc.balance));

    // Crear la cuenta
    batch.set(accRef, {
      name: acc.name,
      type: acc.type,
      balance: initialBalance,
    });

    // Si tiene saldo > 0, creamos el movimiento histórico
    if (initialBalance > 0) {
      const transRef = doc(collection(db, "users", user.uid, "transactions"));
      batch.set(transRef, {
        amount: initialBalance,
        category: "Saldo inicial",
        date: nowIso(),
        type: "income",
        accountId: accRef.id,
        notes: "Configuración inicial",
      });
    }
  }

  await batch.commit();
};

/**
 * ✅ RESET TOTAL DE LA CUENTA
 * - Borra todas las transacciones.
 * - Pone en 0 el saldo de todas las cuentas.
 * - Mantiene las cuentas creadas (solo resetea valores).
 */
export const resetUserData = async (userId: string) => {
  const batch = writeBatch(db);

  // 1. Obtener y borrar todas las transacciones
  const txCol = collection(db, "users", userId, "transactions");
  const txSnapshot = await getDocs(txCol);
  txSnapshot.forEach((doc) => {
    batch.delete(doc.ref);
  });

  // 2. Obtener todas las cuentas y resetear saldo a 0
  const accCol = collection(db, "users", userId, "accounts");
  const accSnapshot = await getDocs(accCol);
  accSnapshot.forEach((doc) => {
    batch.update(doc.ref, { balance: 0 });
  });

  await batch.commit();
};