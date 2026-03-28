import React, { useState } from "react";
import { User } from "firebase/auth";
import { saveOnboardingData } from "../services/storage";
import { Account } from "../types";
import { ArrowRight, Plus, Trash2, Wallet, Building2, CreditCard, Sparkles, Check } from "lucide-react";

interface OnboardingProps {
  user: User;
  onFinish: () => void;
}

export const Onboarding: React.FC<OnboardingProps> = ({ user, onFinish }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);

  // Paso 1: Nombre
  const [name, setName] = useState(user.displayName || "");

  // Paso 2: Cuentas
  const [accounts, setAccounts] = useState<Array<{ id: string; name: string; type: Account["type"]; balance: string }>>([
    { id: "1", name: "Efectivo", type: "cash", balance: "" },
    { id: "2", name: "Banco", type: "bank", balance: "" },
  ]);

  const addAccountRow = () => {
    setAccounts([
      ...accounts,
      { id: Date.now().toString(), name: "", type: "bank", balance: "" },
    ]);
  };

  const removeAccountRow = (id: string) => {
    setAccounts(accounts.filter((a) => a.id !== id));
  };

  const updateAccountRow = (id: string, field: string, value: any) => {
    setAccounts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    );
  };

  const handleFinish = async () => {
    if (!name.trim()) return alert("Por favor dinos tu nombre.");
    if (accounts.length === 0) return alert("Agrega al menos una cuenta para comenzar.");
    
    // Validar nombres vacíos
    if (accounts.some(a => !a.name.trim())) return alert("Todas las cuentas deben tener nombre.");

    setLoading(true);
    try {
      const formattedAccounts = accounts.map(a => ({
        name: a.name,
        type: a.type,
        balance: parseFloat(a.balance) || 0
      }));

      await saveOnboardingData(user, name, formattedAccounts);
      onFinish(); // Recargar o cerrar wizard
    } catch (e) {
      console.error(e);
      alert("Hubo un error al guardar tu configuración.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
      <div className="max-w-md w-full">
        
        {/* Barra de progreso */}
        <div className="flex gap-2 mb-8 justify-center">
          <div className={`h-1.5 w-8 rounded-full transition-colors ${step >= 1 ? "bg-blue-600" : "bg-gray-200"}`} />
          <div className={`h-1.5 w-8 rounded-full transition-colors ${step >= 2 ? "bg-blue-600" : "bg-gray-200"}`} />
        </div>

        {/* PASO 1: BIENVENIDA Y NOMBRE */}
        {step === 1 && (
          <div className="text-center space-y-6 animate-in slide-in-from-right-8 duration-500">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600 mb-4 shadow-sm">
              <Sparkles size={32} />
            </div>
            
            <h1 className="text-3xl font-bold text-gray-800">¡Hola! 👋</h1>
            <p className="text-gray-500 text-lg">
              Bienvenido a tu nueva Billetera. Antes de empezar, ¿cómo te gustaría que te llamemos?
            </p>

            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre o apodo"
              className="w-full text-center text-2xl font-bold border-b-2 border-gray-200 focus:border-blue-600 outline-none py-2 bg-transparent placeholder:text-gray-300 transition-colors"
            />

            <button
              onClick={() => name.trim() && setStep(2)}
              disabled={!name.trim()}
              className="mt-8 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-blue-200 transition-all flex items-center gap-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continuar <ArrowRight size={20} />
            </button>
          </div>
        )}

        {/* PASO 2: CONFIGURAR CUENTAS */}
        {step === 2 && (
          <div className="space-y-6 animate-in slide-in-from-right-8 duration-500">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-800">Tus Cuentas</h2>
              <p className="text-gray-500">Configura tus saldos iniciales.</p>
            </div>

            <div className="max-h-[50vh] overflow-y-auto space-y-3 pr-1 -mr-1">
              {accounts.map((acc) => (
                <div key={acc.id} className="flex gap-2 items-center bg-gray-50 p-3 rounded-2xl border border-gray-100 group focus-within:border-blue-300 transition-colors">
                  {/* Selector de Icono */}
                  <div className="relative">
                    <select
                      value={acc.type}
                      onChange={(e) => updateAccountRow(acc.id, "type", e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    >
                      <option value="cash">Efectivo</option>
                      <option value="bank">Banco</option>
                      <option value="credit">Crédito</option>
                    </select>
                    <div className={`p-3 rounded-xl ${
                      acc.type === "cash" ? "bg-green-100 text-green-600" :
                      acc.type === "credit" ? "bg-purple-100 text-purple-600" :
                      "bg-blue-100 text-blue-600"
                    }`}>
                      {acc.type === "cash" ? <Wallet size={20} /> :
                       acc.type === "credit" ? <CreditCard size={20} /> :
                       <Building2 size={20} />}
                    </div>
                  </div>

                  {/* Inputs */}
                  <div className="flex-1 space-y-1">
                    <input
                      value={acc.name}
                      onChange={(e) => updateAccountRow(acc.id, "name", e.target.value)}
                      placeholder="Nombre (ej. Banco Galicia)"
                      className="w-full bg-transparent font-semibold text-gray-800 outline-none placeholder:font-normal placeholder:text-gray-400 text-sm"
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-gray-400 text-xs font-bold">$</span>
                      <input
                        type="number"
                        value={acc.balance}
                        onChange={(e) => updateAccountRow(acc.id, "balance", e.target.value)}
                        placeholder="Saldo inicial"
                        className="w-full bg-transparent text-sm outline-none text-gray-600"
                      />
                    </div>
                  </div>

                  {/* Borrar */}
                  <button 
                    onClick={() => removeAccountRow(acc.id)}
                    className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              
              <button
                onClick={addAccountRow}
                className="w-full py-3 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 font-semibold hover:border-blue-300 hover:text-blue-500 transition-colors flex items-center justify-center gap-2"
              >
                <Plus size={20} /> Agregar otra cuenta
              </button>
            </div>

            <div className="pt-4 flex gap-3">
              <button
                onClick={() => setStep(1)}
                className="flex-1 py-3 text-gray-500 font-semibold hover:bg-gray-50 rounded-2xl transition-colors"
              >
                Volver
              </button>
              <button
                onClick={handleFinish}
                disabled={loading}
                className="flex-[2] bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-bold shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-2"
              >
                {loading ? "Configurando..." : <>¡Comenzar! <Check size={20} /></>}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};