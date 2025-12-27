import React, { useEffect, useMemo, useState } from "react";
import { Transaction, Account } from "../types";
import { Save, X, ArrowUpCircle, ArrowDownCircle, ArrowRightCircle } from "lucide-react";

// ---------- Helpers de fecha (ANTI “día anterior” por UTC) ----------
function localYYYYMMDD(d = new Date()) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Convierte "YYYY-MM-DD" a un ISO estable sin corrimiento por zona horaria.
 * Truco: usar mediodía local (12:00) para evitar que UTC lo pase a día anterior.
 */
function toStableIsoFromLocalDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map((x) => parseInt(x, 10));
  const localNoon = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
  return localNoon.toISOString();
}

// ---------- Categorías ----------
const INCOME_CATEGORIES = [
  "Otros Ingresos", // default (OTROS)
  "Ventas",
  "Sueldo",
  "Trabajos Extra",
  "Inversiones",
  "Regalos",
];

const EXPENSE_CATEGORIES = [
  "💸 Otros Gastos", // default (OTROS)
  "🏠 Vivienda",
  "🛒 Supermercado",
  "🍽️ Comida fuera",
  "💡 Servicios",
  "🚌 Transporte",
  "💊 Salud",
  "🎉 Ocio",
  "📚 Educación",
  "👕 Ropa",
  "🏦 Impuestos",
  "🔧 Mantenimiento",
  "🐾 Mascotas",
];

interface TransactionFormProps {
  onSubmit: (transaction: Omit<Transaction, "id">) => void;
  onCancel: () => void;
  accounts: Account[];
  initialData?: Transaction | null;
}

export const TransactionForm: React.FC<TransactionFormProps> = ({
  onSubmit,
  onCancel,
  accounts,
  initialData,
}) => {
  const [amount, setAmount] = useState(""); // string limpio (solo números)
  const [type, setType] = useState<"expense" | "income" | "transfer">(initialData?.type || "expense");

  // ✅ default OTROS por tipo
  const defaultCategory = useMemo(() => {
    if (type === "income") return "Otros Ingresos";
    if (type === "expense") return "💸 Otros Gastos";
    return "Transferencia";
  }, [type]);

  const [category, setCategory] = useState<string>(initialData?.category || defaultCategory);

  // ✅ fecha local (sin UTC)
  const [date, setDate] = useState<string>(() => {
    if (initialData?.date) {
      const d = new Date(initialData.date);
      if (!isNaN(d.getTime())) return localYYYYMMDD(d);
    }
    return localYYYYMMDD(new Date());
  });

  const [accountId, setAccountId] = useState(
    initialData?.accountId || (accounts.length > 0 ? accounts[0].id : "")
  );

  const [toAccountId, setToAccountId] = useState(
    initialData?.toAccountId ||
      (accounts.length > 1 ? accounts.find((a) => a.id !== accountId)?.id || "" : "")
  );

  const [notes, setNotes] = useState(initialData?.notes || "");

  // ✅ si cambia el tipo, reseteo categoría a OTROS del tipo
  useEffect(() => {
    setCategory(type === "transfer" ? "Transferencia" : defaultCategory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  // ✅ si cambia accountId en transfer, asegurar destino distinto
  useEffect(() => {
    if (type !== "transfer") return;
    if (!toAccountId || toAccountId === accountId) {
      const candidate = accounts.find((a) => a.id !== accountId)?.id || "";
      setToAccountId(candidate);
    }
  }, [accountId, type, accounts, toAccountId]);

  // --- LÓGICA DE PUNTOS DE MILES ---
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, "");
    setAmount(rawValue);
  };

  const displayAmount = amount ? new Intl.NumberFormat("es-AR").format(parseFloat(amount)) : "";

  const incomeOptions = INCOME_CATEGORIES;
  const expenseOptions = EXPENSE_CATEGORIES;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const amountNumber = parseFloat(amount);
    if (isNaN(amountNumber) || amountNumber <= 0) {
      alert("Por favor ingresa un monto válido");
      return;
    }

    if (!accountId) {
      alert("Debes seleccionar una cuenta");
      return;
    }

    if (type === "transfer") {
      if (!toAccountId || accountId === toAccountId) {
        alert("Para transferir, elige una cuenta destino diferente.");
        return;
      }
    }

    onSubmit({
      amount: amountNumber,
      category: type === "transfer" ? "Transferencia" : category,
      date: toStableIsoFromLocalDate(date), // ✅ SIN corrimiento
      type,
      accountId,
      toAccountId: type === "transfer" ? toAccountId : undefined,
      notes: notes?.trim() ? notes.trim() : undefined,
    });

    setAmount("");
    setNotes("");
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-100 mb-20">
      <div className="flex justify-between items-center mb-6">
        <h3 className="font-bold text-lg text-gray-800">
          {initialData ? "Editar Operación" : "Nueva Operación"}
        </h3>
        <button type="button" onClick={onCancel}>
          <X size={24} className="text-gray-400" />
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          type="button"
          onClick={() => setType("expense")}
          className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all border-2 ${
            type === "expense" ? "bg-red-50 text-red-600 border-red-100" : "bg-white text-gray-400 border-transparent"
          }`}
        >
          <ArrowDownCircle size={20} /> <span className="text-xs font-bold">Gasto</span>
        </button>

        <button
          type="button"
          onClick={() => setType("income")}
          className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all border-2 ${
            type === "income" ? "bg-green-50 text-green-600 border-green-100" : "bg-white text-gray-400 border-transparent"
          }`}
        >
          <ArrowUpCircle size={20} /> <span className="text-xs font-bold">Ingreso</span>
        </button>

        <button
          type="button"
          onClick={() => setType("transfer")}
          className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all border-2 ${
            type === "transfer" ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-white text-gray-400 border-transparent"
          }`}
        >
          <ArrowRightCircle size={20} /> <span className="text-xs font-bold">Transferir</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Monto</label>
          <div className="relative">
            <span className="absolute left-4 top-3.5 text-gray-400 font-bold">$</span>
            <input
              type="text"
              inputMode="numeric"
              value={displayAmount}
              onChange={handleAmountChange}
              className="w-full pl-8 pr-4 py-3 bg-gray-50 rounded-xl border border-gray-200 outline-none focus:border-blue-500 font-bold text-lg"
              placeholder="0"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Fecha</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 outline-none"
            required
          />
        </div>

        {type !== "transfer" && (
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 outline-none"
            >
              {(type === "income" ? incomeOptions : expenseOptions).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-gray-400 mt-1">
              Por defecto queda en <b>OTROS</b>, si querés cambiá la categoría desde la lista.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
              {type === "income" ? "Cuenta Destino" : "Cuenta Origen"}
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} (${Number(acc.balance || 0).toLocaleString("es-AR")})
                </option>
              ))}
            </select>
          </div>

          {type === "transfer" && (
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cuenta Destino</label>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-blue-200 outline-none bg-blue-50"
              >
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (${Number(acc.balance || 0).toLocaleString("es-AR")})
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Notas</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 outline-none"
            rows={2}
            placeholder="Opcional..."
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
        >
          <Save size={20} /> Guardar Operación
        </button>
      </form>
    </div>
  );
};
