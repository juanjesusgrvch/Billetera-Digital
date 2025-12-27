import React, { useEffect, useMemo, useState } from "react";
import { Account } from "../types";
import { CreditCard, Wallet, Building2, Plus, Save, Pencil, X, Trash2 } from "lucide-react";

interface AccountsViewProps {
  accounts: Account[];
  onAddAccount: (account: Account) => void;
  onUpdateAccount: (account: Account) => void;
  onDeleteAccount?: (accountId: string) => Promise<void> | void; // ✅ puede ser async
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  onAddAccount,
  onUpdateAccount,
  onDeleteAccount,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);

  // ✅ siempre tomamos el objeto actual desde props (evita “stale state”)
  const editingAccount = useMemo(
    () => (editingAccountId ? accounts.find((a) => a.id === editingAccountId) || null : null),
    [editingAccountId, accounts]
  );

  const [accName, setAccName] = useState("");
  const [accType, setAccType] = useState<"bank" | "cash" | "credit">("bank");
  const [accBalance, setAccBalance] = useState("");

  const resetForm = () => {
    setAccName("");
    setAccType("bank");
    setAccBalance("");
    setEditingAccountId(null);
    setIsFormOpen(false);
  };

  const startEditing = (acc: Account) => {
    setEditingAccountId(acc.id);
    setIsFormOpen(true);
  };

  // ✅ Cada vez que cambia la cuenta real (por snapshot), refrescamos el formulario
  useEffect(() => {
    if (!editingAccount) return;
    setAccName(editingAccount.name);
    setAccType(editingAccount.type);
    setAccBalance(String(Math.max(0, Number(editingAccount.balance || 0))));
  }, [editingAccount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const raw = parseFloat(accBalance);
    const balanceNum = Number.isFinite(raw) ? Math.max(0, raw) : 0;

    if (editingAccount) {
      onUpdateAccount({
        ...editingAccount,
        name: accName,
        type: accType as any,
        balance: balanceNum,
      });
    } else {
      onAddAccount({
        id: "",
        name: accName,
        type: accType as any,
        balance: balanceNum,
      });
    }

    resetForm();
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "cash":
        return <Wallet size={24} className="text-green-600" />;
      case "credit":
        return <CreditCard size={24} className="text-purple-600" />;
      case "bank":
        return <Building2 size={24} className="text-blue-600" />;
      default:
        return <Wallet size={24} />;
    }
  };

  const handleDelete = async () => {
    if (!editingAccount) return;

    if (!onDeleteAccount) {
      alert("Falta conectar onDeleteAccount desde App.tsx");
      return;
    }

    // ✅ chequeo con dato real (no stale)
    if (Number(editingAccount.balance || 0) !== 0) {
      alert("Para borrar una cuenta, su saldo debe ser $0.");
      return;
    }

    const ok = window.confirm("¿Eliminar esta cuenta? Esta acción no se puede deshacer.");
    if (!ok) return;

    try {
      await onDeleteAccount(editingAccount.id);
      resetForm();
    } catch (e: any) {
      alert(e?.message || String(e));
      // NO reseteamos el form si falló
    }
  };

  return (
    <div className="p-4 pb-24">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-gray-800">Mis Cuentas</h2>

        {!isFormOpen && (
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-md"
          >
            <Plus size={18} /> Nueva
          </button>
        )}
      </div>

      {isFormOpen && (
        <div className="bg-white p-4 rounded-2xl shadow-lg border border-blue-100 mb-6">
          <div className="flex justify-between mb-4">
            <h3 className="font-bold text-gray-700">{editingAccount ? "Editar Cuenta" : "Agregar Nueva Cuenta"}</h3>
            <button type="button" onClick={resetForm}>
              <X size={20} className="text-gray-400" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Nombre</label>
              <input
                type="text"
                value={accName}
                onChange={(e) => setAccName(e.target.value)}
                placeholder="Ej: Ahorros..."
                className="w-full p-3 bg-gray-50 rounded-xl border"
                required
              />
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-gray-500 mb-1">Tipo</label>
                <select
                  value={accType}
                  onChange={(e) => setAccType(e.target.value as any)}
                  className="w-full p-3 bg-gray-50 rounded-xl border"
                >
                  <option value="bank">Banco</option>
                  <option value="cash">Efectivo</option>
                  <option value="credit">Crédito</option>
                </select>
              </div>

              <div className="flex-1">
                <label className="block text-xs font-medium text-gray-500 mb-1">Saldo objetivo</label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={accBalance}
                  onChange={(e) => setAccBalance(e.target.value)}
                  placeholder="0"
                  className="w-full p-3 bg-gray-50 rounded-xl border"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  Siempre positivo. Se ajusta con un movimiento automático (ingreso/gasto).
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold flex justify-center items-center gap-2"
            >
              <Save size={18} /> {editingAccount ? "Guardar Cambios" : "Crear Cuenta"}
            </button>

            {editingAccount && (
              <button
                type="button"
                onClick={handleDelete}
                className="w-full py-3 border border-red-200 text-red-600 rounded-xl font-semibold flex justify-center items-center gap-2 hover:bg-red-50"
              >
                <Trash2 size={18} /> Borrar cuenta
              </button>
            )}
          </form>
        </div>
      )}

      <div className="space-y-3">
        {accounts.map((acc) => (
          <div
            key={acc.id}
            className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex justify-between items-center"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-gray-50 rounded-full">{getIcon(acc.type)}</div>
              <div>
                <p className="font-bold text-gray-800">{acc.name}</p>
                <p className="text-xs text-gray-400 capitalize">{acc.type}</p>
              </div>
            </div>

            <div className="text-right">
              <p className="font-bold text-lg text-gray-800">
                ${Math.max(0, Number(acc.balance || 0)).toLocaleString("es-AR")}
              </p>
              <button
                onClick={() => startEditing(acc)}
                className="text-xs text-blue-500 hover:text-blue-700 font-medium flex items-center justify-end gap-1 mt-1 w-full"
              >
                <Pencil size={12} /> Editar
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
