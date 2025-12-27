import React, { useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Transaction, Account } from "../types";
import { TrendingUp, TrendingDown, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";

interface DashboardProps {
  transactions: Transaction[];
  accounts: Account[];
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

const safeDate = (dateStr: string | number | Date) => {
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  } catch {
    return new Date();
  }
};

const monthShort = (d: Date) => d.toLocaleString("es-AR", { month: "short" }).replace(".", "");
const monthFull = (d: Date) => {
  const m = d.toLocaleString("es-AR", { month: "long" });
  const cap = m.charAt(0).toUpperCase() + m.slice(1);
  return `${cap} ${d.getFullYear()}`;
};

const money = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);

function addMonths(base: Date, deltaMonths: number) {
  const d = new Date(base);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  d.setMonth(d.getMonth() + deltaMonths);
  return d;
}

// ✅ excluir movimientos “sistema” del dashboard mensual
const isSystemMovement = (t: Transaction) => {
  const c = (t.category || "").toLowerCase();
  return c === "saldo inicial" || c === "ajuste de saldo";
};

// ✅ Tooltip custom para flujo por cuenta (saldo real en azul)
// NOTA: Usamos 'any' en las props para evitar conflictos de tipado con Recharts
function FlowTooltip({ active, payload, label }: any) {
  if (!active || !payload || payload.length === 0) return null;

  // Ahora TypeScript no se quejará al buscar .dataKey o .value
  const ingresos = Number(payload.find((p: any) => p.dataKey === "ingresos")?.value || 0);
  const egresos = Number(payload.find((p: any) => p.dataKey === "egresos")?.value || 0);
  const saldoReal = ingresos - egresos;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm">
      <div className="font-bold text-gray-800 mb-1">{label}</div>
      <div className="flex justify-between gap-6">
        <span className="text-gray-500">Ingresos</span>
        <span className="font-semibold text-green-600">{money(ingresos)}</span>
      </div>
      <div className="flex justify-between gap-6">
        <span className="text-gray-500">Egresos</span>
        <span className="font-semibold text-red-600">{money(egresos)}</span>
      </div>
      <div className="mt-2 pt-2 border-t flex justify-between gap-6">
        <span className="text-blue-600 font-medium">Saldo real</span>
        <span className="text-blue-600 font-bold">{money(saldoReal)}</span>
      </div>
    </div>
  );
}

export const Dashboard: React.FC<DashboardProps> = ({ transactions, accounts }) => {
  const [monthOffset, setMonthOffset] = useState(0);

  // ✅ solo “reales” para stats y mensual
  const realTx = useMemo(
    () => transactions.filter((t) => (t.type === "income" || t.type === "expense") && !isSystemMovement(t)),
    [transactions]
  );

  const stats = useMemo(() => {
    const income = realTx.filter((t) => t.type === "income").reduce((acc, c) => acc + Number(c.amount || 0), 0);
    const expense = realTx.filter((t) => t.type === "expense").reduce((acc, c) => acc + Number(c.amount || 0), 0);
    return { income, expense };
  }, [realTx]);

  // Gastos por categoría (reales)
  const expenseCategoryData = useMemo(() => {
    const expenses = realTx.filter((t) => t.type === "expense");
    const grouped = expenses.reduce((acc, curr) => {
      const cat = curr.category || "💸 Otros Gastos";
      acc[cat] = (acc[cat] || 0) + Number(curr.amount || 0);
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [realTx]);

  // ✅ Ingresos por categoría (nuevo gráfico circular)
  const incomeCategoryData = useMemo(() => {
    const incomes = realTx.filter((t) => t.type === "income");
    const grouped = incomes.reduce((acc, curr) => {
      const cat = curr.category || "Otros Ingresos";
      acc[cat] = (acc[cat] || 0) + Number(curr.amount || 0);
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [realTx]);

  // Mensual 6 meses (solo reales)
  const monthlyData = useMemo(() => {
    const endMonth = addMonths(new Date(), monthOffset);
    const startMonth = addMonths(endMonth, -5);

    const months: Array<{ key: string; label: string; full: string; ingresos: number; gastos: number }> = [];

    for (let i = 0; i < 6; i++) {
      const m = addMonths(startMonth, i);
      const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
      months.push({
        key,
        label: monthShort(m),
        full: monthFull(m),
        ingresos: 0,
        gastos: 0,
      });
    }

    const idx = new Map<string, number>();
    months.forEach((m, i) => idx.set(m.key, i));

    realTx.forEach((t) => {
      const d = safeDate(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const pos = idx.get(key);
      if (pos === undefined) return;

      if (t.type === "income") months[pos].ingresos += Number(t.amount || 0);
      if (t.type === "expense") months[pos].gastos += Number(t.amount || 0);
    });

    return months;
  }, [realTx, monthOffset]);

  const monthLabelMap = useMemo(() => {
    const m = new Map<string, string>();
    monthlyData.forEach((x) => m.set(x.label, x.full));
    return m;
  }, [monthlyData]);

  const canGoForward = monthOffset < 0;

  // Flujo por cuenta (solo reales)
  const flowByAccount = useMemo(() => {
    const map: Record<string, { name: string; ingresos: number; egresos: number }> = {};

    for (const acc of accounts) {
      map[acc.id] = { name: acc.name, ingresos: 0, egresos: 0 };
    }

    for (const t of realTx) {
      const amt = Number(t.amount || 0);
      if (!map[t.accountId]) continue;
      if (t.type === "income") map[t.accountId].ingresos += amt;
      if (t.type === "expense") map[t.accountId].egresos += amt;
    }

    return Object.values(map);
  }, [realTx, accounts]);

  const totalBalance = accounts.reduce((acc, a) => acc + Number(a.balance || 0), 0);

  return (
    <div className="space-y-6 pb-24 pt-4">
      {/* TARJETA BALANCE */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-200">
        <h2 className="text-blue-100 text-sm font-medium mb-2">Balance Total</h2>
        <div className="text-4xl font-bold mb-8 tracking-tight">{money(totalBalance)}</div>

        <div className="flex gap-4">
          <div className="flex-1 bg-white/10 rounded-2xl p-3 backdrop-blur-md border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp size={16} className="text-green-300" />
              <span className="text-xs text-green-200">Ingresos</span>
            </div>
            <p className="font-semibold text-lg text-green-300">{money(stats.income)}</p>
          </div>

          <div className="flex-1 bg-white/10 rounded-2xl p-3 backdrop-blur-md border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown size={16} className="text-red-300" />
              <span className="text-xs text-red-200">Gastos</span>
            </div>
            <p className="font-semibold text-lg text-red-300">{money(stats.expense)}</p>
          </div>
        </div>
      </div>

      {/* BALANCE MENSUAL (6 meses + flechas) */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800">Balance Mensual (últimos 6 meses)</h3>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setMonthOffset((o) => o - 6)}
              className="p-2 rounded-full hover:bg-gray-100 text-gray-500"
              aria-label="Ver 6 meses anteriores"
              title="Ver 6 meses anteriores"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={() => canGoForward && setMonthOffset((o) => Math.min(0, o + 6))}
              className={`p-2 rounded-full hover:bg-gray-100 ${
                canGoForward ? "text-gray-500" : "text-gray-300 cursor-not-allowed"
              }`}
              aria-label="Ver 6 meses siguientes"
              title="Ver 6 meses siguientes"
              disabled={!canGoForward}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} barGap={8} margin={{ left: 34, right: 12, top: 10, bottom: 10 }}>
              <XAxis dataKey="label" tick={{ fill: "#9CA3AF", fontSize: 12 }} />
              <YAxis
                width={78}
                tickFormatter={(v) => new Intl.NumberFormat("es-AR").format(v)}
                tick={{ fill: "#9CA3AF", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value: number, name: string) => [money(value), name]}
                labelFormatter={(label: string) => monthLabelMap.get(label) || label}
              />
              <Legend />
              <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[6, 6, 6, 6]} />
              <Bar dataKey="gastos" name="Gastos" fill="#ef4444" radius={[6, 6, 6, 6]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* FLUJO POR CUENTA */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-800 mb-6">Flujo por Cuenta</h3>

        <div className="-mx-4 px-4 overflow-x-auto">
          <div className="w-full min-w-0">
            <div
              style={{
                minWidth: Math.min(900, Math.max(520, flowByAccount.length * 140)),
              }}
              className="h-80"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={flowByAccount} barGap={14} margin={{ left: 40, right: 12, top: 10, bottom: 18 }}>
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tick={{ fontSize: 12, fill: "#6B7280" }}
                    angle={flowByAccount.length >= 5 ? -20 : 0}
                    textAnchor={flowByAccount.length >= 5 ? "end" : "middle"}
                    height={flowByAccount.length >= 5 ? 50 : 30}
                  />
                  <YAxis
                    width={84}
                    tickFormatter={(v) => new Intl.NumberFormat("es-AR").format(v)}
                    tick={{ fill: "#9CA3AF", fontSize: 12 }}
                  />
                  <Tooltip content={<FlowTooltip />} />
                  <Legend />
                  <Bar dataKey="ingresos" name="Ingresos" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="egresos" name="Egresos" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* INGRESOS POR CATEGORÍA (NUEVO PIE) */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-800 mb-2">Ingresos por Categoría</h3>
        <div className="h-64 w-full relative min-w-0">
          {incomeCategoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={incomeCategoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {incomeCategoryData.map((_, index) => (
                    <Cell key={`inc-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => money(value)} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 text-sm">
              <AlertCircle size={32} className="mb-2 opacity-50" />
              No hay ingresos
            </div>
          )}
        </div>
      </div>

      {/* GASTOS POR CATEGORÍA */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="font-bold text-gray-800 mb-2">Gastos por Categoría</h3>
        <div className="h-64 w-full relative min-w-0">
          {expenseCategoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={expenseCategoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {expenseCategoryData.map((_, index) => (
                    <Cell key={`exp-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => money(value)} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 text-sm">
              <AlertCircle size={32} className="mb-2 opacity-50" />
              No hay gastos
            </div>
          )}
        </div>
      </div>
    </div>
  );
};