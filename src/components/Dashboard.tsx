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
  CartesianGrid,
} from "recharts";
import { Transaction, Account } from "../types";
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Wallet,
} from "lucide-react";

interface DashboardProps {
  transactions: Transaction[];
  accounts: Account[];
}

const SAFE_COLORS = [
  "#3b82f6",
  "#10b981",
  "#8b5cf6",
  "#f59e0b",
  "#06b6d4",
  "#6366f1",
];
const PIE_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
];

const safeDate = (dateStr: string | number | Date) => {
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? new Date() : d;
  } catch {
    return new Date();
  }
};

const monthShort = (d: Date) =>
  d.toLocaleString("es-AR", { month: "short" }).replace(".", "");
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

// Helper para detectar movimientos de sistema (solo para filtrar los graficos de torta y mensual)
const isSystemMovement = (t: Transaction) => {
  const c = (t.category || "").toLowerCase();
  return c === "saldo inicial" || c === "ajuste de saldo";
};

// Tooltip para el gráfico de Saldos por Cuenta
function BalanceTooltip({ active, payload, label }: any) {
  if (!active || !payload || payload.length === 0) return null;
  const valor = Number(payload[0].value);
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 text-sm z-50">
      <div className="font-bold text-gray-800 mb-1">{label}</div>
      <div className="flex gap-2">
        <span className="text-gray-500">Saldo:</span>
        <span className="font-bold text-blue-600">{money(valor)}</span>
      </div>
    </div>
  );
}

export const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  accounts,
}) => {
  const [monthOffset, setMonthOffset] = useState(0);

  // 1. STATS GLOBALES (Corregido)
  // Deben incluir ABSOLUTAMENTE TODO (Saldo inicial, Ajustes, etc.) para que cuadren con el Patrimonio.
  const totalStats = useMemo(() => {
    // Sumar todo lo que sea 'income' sin filtrar nada
    const income = transactions
      .filter((t) => t.type === "income")
      .reduce((acc, c) => acc + Number(c.amount || 0), 0);

    // Sumar todo lo que sea 'expense' sin filtrar nada
    const expense = transactions
      .filter((t) => t.type === "expense")
      .reduce((acc, c) => acc + Number(c.amount || 0), 0);

    return { income, expense };
  }, [transactions]);

  // 2. Transacciones "Reales" (filtradas) para gráficos de flujo mensual y tortas
  //    Aquí SÍ excluimos 'Saldo inicial' para ver solo la operación genuina del mes.
  const realTx = useMemo(
    () =>
      transactions.filter(
        (t) =>
          (t.type === "income" || t.type === "expense") && !isSystemMovement(t),
      ),
    [transactions],
  );

  // 3. Data para Gráfico de Saldos
  const accountsData = useMemo(() => {
    return accounts
      .map((acc) => ({
        name: acc.name,
        balance: Number(acc.balance || 0),
      }))
      .sort((a, b) => b.balance - a.balance);
  }, [accounts]);

  // 4. Categorías (Ingresos y Gastos)
  const expenseCategoryData = useMemo(() => {
    const expenses = realTx.filter((t) => t.type === "expense");
    const grouped = expenses.reduce(
      (acc, curr) => {
        const cat = curr.category || "💸 Gastos";
        acc[cat] = (acc[cat] || 0) + Number(curr.amount || 0);
        return acc;
      },
      {} as Record<string, number>,
    );

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [realTx]);

  const incomeCategoryData = useMemo(() => {
    const incomes = realTx.filter((t) => t.type === "income");
    const grouped = incomes.reduce(
      (acc, curr) => {
        const cat = curr.category || "💰 Ingresos";
        acc[cat] = (acc[cat] || 0) + Number(curr.amount || 0);
        return acc;
      },
      {} as Record<string, number>,
    );

    return Object.entries(grouped)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [realTx]);

  // 5. Histórico Mensual
  const monthlyData = useMemo(() => {
    const endMonth = addMonths(new Date(), monthOffset);
    const startMonth = addMonths(endMonth, -5);

    const months: Array<{
      key: string;
      label: string;
      full: string;
      ingresos: number;
      gastos: number;
    }> = [];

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
  const totalBalance = accounts.reduce(
    (acc, a) => acc + Number(a.balance || 0),
    0,
  );

  // Cálculo de altura dinámica para gráfico de cuentas
  const accountsChartHeight = Math.max(250, accountsData.length * 60);

  return (
    <div className="space-y-6 pb-24 pt-4">
      {/* TARJETA BALANCE TOTAL */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-200">
        <h2 className="text-blue-100 text-sm font-medium mb-2">
          Patrimonio Neto Total
        </h2>
        <div className="text-4xl font-bold mb-8 tracking-tight">
          {money(totalBalance)}
        </div>

        <div className="flex gap-4">
          <div className="flex-1 bg-white/10 rounded-2xl p-3 backdrop-blur-md border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp size={16} className="text-green-300" />
              <span className="text-xs text-green-200">Ingresos Totales</span>
            </div>
            <p className="font-semibold text-lg text-green-300">
              {money(totalStats.income)}
            </p>
          </div>

          <div className="flex-1 bg-white/10 rounded-2xl p-3 backdrop-blur-md border border-white/10">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown size={16} className="text-red-300" />
              <span className="text-xs text-red-200">Gastos Totales</span>
            </div>
            <p className="font-semibold text-lg text-red-300">
              {money(totalStats.expense)}
            </p>
          </div>
        </div>
      </div>

      {/* BALANCE MENSUAL (Ingresos vs Gastos) */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-800">Flujo Mensual</h3>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMonthOffset((o) => o - 6)}
              className="p-2 rounded-full hover:bg-gray-100 text-gray-500"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() =>
                canGoForward && setMonthOffset((o) => Math.min(0, o + 6))
              }
              className={`p-2 rounded-full hover:bg-gray-100 ${
                canGoForward
                  ? "text-gray-500"
                  : "text-gray-300 cursor-not-allowed"
              }`}
              disabled={!canGoForward}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          className="h-72 w-full min-w-0"
          style={{ minHeight: "300px", width: "100%" }}
        >
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            minHeight={0}
          >
            <BarChart
              data={monthlyData}
              barGap={8}
              margin={{ left: 10, right: 10, top: 10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#f0f0f0"
              />
              <XAxis
                dataKey="label"
                tick={{ fill: "#9CA3AF", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                hide
                tickFormatter={(v) =>
                  new Intl.NumberFormat("es-AR", {
                    notation: "compact",
                  }).format(v)
                }
              />
              <Tooltip
                cursor={{ fill: "#f9fafb" }}
                formatter={(value: number, name: string) => [
                  money(value),
                  name,
                ]}
                labelFormatter={(label: string) =>
                  monthLabelMap.get(label) || label
                }
                contentStyle={{
                  borderRadius: "12px",
                  border: "none",
                  boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                }}
              />
              <Legend iconType="circle" />
              <Bar
                dataKey="ingresos"
                name="Ingresos"
                fill="#10b981"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
              <Bar
                dataKey="gastos"
                name="Gastos"
                fill="#ef4444"
                radius={[4, 4, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* GRÁFICO 2: SALDOS POR CUENTA (HORIZONTAL) */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
            <Wallet size={20} />
          </div>
          <h3 className="font-bold text-gray-800">Estado de Cuentas</h3>
        </div>

        <div className="w-full overflow-hidden">
          <div style={{ height: accountsChartHeight, width: "100%" }}>
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              minHeight={0}
            >
              <BarChart
                layout="vertical"
                data={accountsData}
                margin={{ top: 20, right: 30, left: 10, bottom: 5 }}
                barSize={32}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#f0f0f0"
                />

                {/* Eje X Arriba */}
                <XAxis
                  type="number"
                  orientation="top"
                  tickFormatter={(v) =>
                    new Intl.NumberFormat("es-AR", {
                      notation: "compact",
                    }).format(v)
                  }
                  tick={{ fill: "#9CA3AF", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                {/* Eje Y con Nombres */}
                <YAxis
                  type="category"
                  dataKey="name"
                  width={100}
                  tick={{ fill: "#374151", fontSize: 12, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  content={<BalanceTooltip />}
                  cursor={{ fill: "transparent" }}
                />

                <Bar dataKey="balance" radius={[0, 6, 6, 0]}>
                  {accountsData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={SAFE_COLORS[index % SAFE_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* GRÁFICOS DE TORTA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Ingresos por Categoría */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="font-bold text-gray-800 mb-2 text-center">
            Ingresos por Categoría
          </h3>
          <div
            className="h-64 w-full relative min-w-0"
            style={{ minHeight: "250px" }}
          >
            {incomeCategoryData.length > 0 ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
              >
                <PieChart>
                  <Pie
                    data={incomeCategoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {incomeCategoryData.map((_, index) => (
                      <Cell
                        key={`inc-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => money(value)} />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconType="circle"
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 text-sm">
                <AlertCircle size={32} className="mb-2 opacity-50" />
                Sin datos de ingresos reales
              </div>
            )}
          </div>
        </div>

        {/* Gastos por Categoría */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col">
          <h3 className="font-bold text-gray-800 mb-2 text-center">
            Gastos por Categoría
          </h3>
          <div
            className="h-64 w-full relative min-w-0"
            style={{ minHeight: "250px" }}
          >
            {expenseCategoryData.length > 0 ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
              >
                <PieChart>
                  <Pie
                    data={expenseCategoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {expenseCategoryData.map((_, index) => (
                      <Cell
                        key={`exp-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => money(value)} />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    iconType="circle"
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 text-sm">
                <AlertCircle size={32} className="mb-2 opacity-50" />
                Sin datos de gastos reales
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
