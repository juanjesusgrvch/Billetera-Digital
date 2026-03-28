import React, { useMemo, useState } from "react";
import { Transaction, Account } from "../types";
import { Trash2, Pencil, Filter } from "lucide-react";

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  onDelete: (t: Transaction) => void;
  onEdit: (t: Transaction) => void;
}

const safeDate = (v: any) => {
  try {
    const d = new Date(v);
    if (isNaN(d.getTime())) return new Date();
    return d;
  } catch {
    return new Date();
  }
};

const monthLabel = (m: number) =>
  new Date(2025, m, 1).toLocaleString("es-AR", { month: "long" }).replace(/^\w/, (c) => c.toUpperCase());

export const TransactionList: React.FC<TransactionListProps> = ({ transactions, accounts, onDelete, onEdit }) => {
  const [filterMonth, setFilterMonth] = useState<string>(""); // "0".."11"
  const [filterYear, setFilterYear] = useState<string>("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [filterAccountId, setFilterAccountId] = useState<string>("");

  const accountNameById = useMemo(() => {
    const m = new Map<string, string>();
    accounts.forEach((a) => m.set(a.id, a.name));
    return m;
  }, [accounts]);

  // Obtener años disponibles
  const years = useMemo(() => {
    const set = new Set<number>();
    transactions.forEach((t) => set.add(safeDate(t.date).getFullYear()));
    return Array.from(set).sort((a, b) => b - a);
  }, [transactions]);

  // Obtener categorías disponibles (sin duplicados)
  const categories = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => {
      if (t.category) set.add(t.category);
    });
    return Array.from(set).sort();
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const d = safeDate(t.date);
      // Filtro Fecha
      if (filterYear && d.getFullYear() !== Number(filterYear)) return false;
      if (filterMonth && d.getMonth() !== Number(filterMonth)) return false;
      
      // Filtro Categoría
      if (filterCategory && t.category !== filterCategory) return false;

      // Filtro Cuenta (debe coincidir con origen O destino)
      if (filterAccountId) {
        const isOrigin = t.accountId === filterAccountId;
        const isDest = t.toAccountId === filterAccountId;
        if (!isOrigin && !isDest) return false;
      }

      return true;
    });
  }, [transactions, filterMonth, filterYear, filterCategory, filterAccountId]);

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-400">
        <p>No hay movimientos aún.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-32">
      {/* Barra de Filtros */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2 text-gray-700 font-semibold mb-3">
          <Filter size={16} /> Filtros
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {/* Mes */}
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-gray-50 text-xs sm:text-sm outline-none focus:border-blue-500"
          >
            <option value="">Mes (todos)</option>
            {Array.from({ length: 12 }).map((_, m) => (
              <option key={m} value={String(m)}>
                {monthLabel(m)}
              </option>
            ))}
          </select>

          {/* Año */}
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-gray-50 text-xs sm:text-sm outline-none focus:border-blue-500"
          >
            <option value="">Año (todos)</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          {/* Categoría */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-gray-50 text-xs sm:text-sm outline-none focus:border-blue-500"
          >
            <option value="">Categoría (todas)</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Cuenta */}
          <select
            value={filterAccountId}
            onChange={(e) => setFilterAccountId(e.target.value)}
            className="px-3 py-2 rounded-xl border bg-gray-50 text-xs sm:text-sm outline-none focus:border-blue-500"
          >
            <option value="">Cuenta (todas)</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>
        </div>

        {(filterMonth || filterYear || filterCategory || filterAccountId) && (
          <div className="mt-3 text-right">
            <button
              onClick={() => {
                setFilterMonth("");
                setFilterYear("");
                setFilterCategory("");
                setFilterAccountId("");
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      {/* Lista de Resultados */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-40 text-gray-400">
          <p>No hay movimientos para esos filtros.</p>
        </div>
      ) : (
        filtered.map((t) => {
          const accName = accountNameById.get(t.accountId) || "Cuenta";
          const d = safeDate(t.date);

          return (
            <div
              key={t.id}
              className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center group"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-sm ${
                    t.type === "income"
                      ? "bg-green-100 text-green-600"
                      : t.type === "transfer"
                      ? "bg-blue-100 text-blue-600"
                      : "bg-red-50 text-red-500"
                  }`}
                >
                  {t.type === "income" ? "↓" : t.type === "transfer" ? "↔" : "↑"}
                </div>

                <div>
                  <p className="font-bold text-gray-800 text-sm">{t.category}</p>

                  <p className="text-xs text-gray-400 mt-0.5">
                    {d.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" })}

                    <span className="ml-2 text-gray-500">
                      • <span className="font-semibold">{accName}</span>
                      {t.type === "transfer" && t.toAccountId
                        ? ` → ${accountNameById.get(t.toAccountId) || "Destino"}`
                        : ""}
                    </span>

                    {t.notes && <span className="hidden sm:inline"> • {t.notes}</span>}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <p className={`font-bold ${t.type === "income" ? "text-green-600" : t.type === "expense" ? "text-red-600" : "text-blue-600"}`}>
                  {t.type === "expense" && "- "}
                  ${Number(t.amount).toLocaleString("es-AR")}
                </p>

                <div className="flex justify-end gap-3 mt-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEdit(t)}
                    className="text-blue-500 hover:text-blue-700 bg-blue-50 p-1.5 rounded-lg"
                  >
                    <Pencil size={14} />
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm("¿Borrar este movimiento? Se ajustará el saldo.")) onDelete(t);
                    }}
                    className="text-red-500 hover:text-red-700 bg-red-50 p-1.5 rounded-lg"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};