import React, { useState, useEffect, useRef } from "react";
import { onAuthStateChanged, User, updateProfile } from "firebase/auth";
import { auth } from "./services/firebase";
import {
  subscribeToTransactions,
  addTransaction,
  subscribeToAccounts,
  saveAccount,
  updateAccount,
  // ensureDefaultAccounts, // ❌ ELIMINADO: Ya no creamos cuentas por defecto
  deleteTransaction,
  updateTransaction,
  deleteAccount,
  resetUserData,
} from "./services/storage";
import { Transaction, Account } from "./types";
import { Login } from "./components/Login";
import { Dashboard } from "./components/Dashboard";
import { Navigation } from "./components/Navigation";
import { TransactionForm } from "./components/TransactionForm";
import { AccountsView } from "./components/AccountsView";
import { TransactionList } from "./components/TransactionList";
import { Onboarding } from "./components/Onboarding"; // ✅ NUEVO: Importamos el asistente
import { VoiceButton } from "./components/VoiceButton";
import { GeminiTransaction } from "./services/gemini";
import {
  LogOut,
  User as UserIcon,
  X,
  Pencil,
  Trash2,
  AlertCircle,
} from "lucide-react";

/** ✅ Overlay: círculo con “líquido” llenándose (CSS puro) */
function LiquidLoaderOverlay({
  show,
  variant,
}: {
  show: boolean;
  variant: "income" | "expense" | "transfer";
}) {
  if (!show) return null;

  const liquidColor =
    variant === "income"
      ? "rgba(16,185,129,0.95)"
      : variant === "expense"
        ? "rgba(239,68,68,0.95)"
        : "rgba(59,130,246,0.95)";

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center pointer-events-none">
      <div className="rounded-full p-5">
        <div className="liquid-ring">
          <div
            className="liquid-wrap"
            style={{ ["--liquid" as any]: liquidColor }}
          >
            <div className="liquid" />
            <div className="shine" />
          </div>
        </div>
      </div>

      <style>{`
        .liquid-ring{
          border-radius: 9999px;
          padding: 2px;
          background: rgba(255,255,255,0.95);
          box-shadow:
            0 0 0 1px rgba(255,255,255,0.85),
            0 0 18px rgba(255,255,255,0.35),
            0 18px 45px rgba(0,0,0,0.12),
            0 4px 10px rgba(0,0,0,0.08);
        }
        .liquid-wrap{
          width: 96px;
          height: 96px;
          border-radius: 9999px;
          position: relative;
          overflow: hidden;
          background: rgba(255,255,255,0.35);
          backdrop-filter: blur(8px);
          transform: translateZ(0);
        }
        .liquid{
          position: absolute;
          left: -20%;
          bottom: -60%;
          width: 140%;
          height: 140%;
          background: var(--liquid);
          border-radius: 44%;
          transform: translateY(55%) rotate(0deg);
          filter: saturate(1.05);
          animation:
            rise 900ms ease-out forwards,
            wobble 900ms ease-out forwards,
            spin 700ms linear infinite;
        }
        .shine{
          position: absolute;
          top: 10%;
          left: 16%;
          width: 34%;
          height: 50%;
          border-radius: 9999px;
          background: rgba(255,255,255,0.45);
          transform: rotate(-18deg);
          opacity: 0.95;
        }
        @keyframes rise{
          0%   { transform: translateY(55%) rotate(0deg); }
          100% { transform: translateY(-25%) rotate(0deg); }
        }
        @keyframes wobble{
          0%   { border-radius: 46% 42% 44% 48%; }
          50%  { border-radius: 42% 48% 40% 46%; }
          100% { border-radius: 48% 40% 46% 42%; }
        }
        @keyframes spin{
          0%   { rotate: 0deg; }
          100% { rotate: 360deg; }
        }
      `}</style>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [view, setView] = useState<
    "dashboard" | "add" | "history" | "accounts"
  >("dashboard");
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // ✅ Estados de carga para coordinar el Onboarding
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);

  // ✅ Cambiar nombre
  const [showEditName, setShowEditName] = useState(false);
  const [newName, setNewName] = useState("");

  // ✅ auth redirect pending
  const [authRedirectPending, setAuthRedirectPending] = useState(false);

  // ✅ animación “líquido”
  const [showSaveAnimation, setShowSaveAnimation] = useState(false);
  const [saveAnimVariant, setSaveAnimVariant] = useState<
    "income" | "expense" | "transfer"
  >("income");
  const saveAnimTimeoutRef = useRef<number | null>(null);

  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const resetUIToDashboard = () => {
    setView("dashboard");
    setEditingTransaction(null);
    setShowUserMenu(false);
    setShowLogoutConfirm(false);
    setShowResetConfirm(false);
    setShowEditName(false);
    setNewName("");
  };

  const triggerSaveAnimation = (variant: "income" | "expense" | "transfer") => {
    if (saveAnimTimeoutRef.current)
      window.clearTimeout(saveAnimTimeoutRef.current);

    setShowSaveAnimation(false);
    setSaveAnimVariant(variant);

    window.setTimeout(() => {
      setShowSaveAnimation(true);
      saveAnimTimeoutRef.current = window.setTimeout(() => {
        setShowSaveAnimation(false);
        saveAnimTimeoutRef.current = null;
        setView("dashboard");
      }, 950);
    }, 0);
  };

  useEffect(() => {
    return () => {
      if (saveAnimTimeoutRef.current)
        window.clearTimeout(saveAnimTimeoutRef.current);
    };
  }, []);

  // ✅ detectar si venimos de un redirect
  useEffect(() => {
    const pending = sessionStorage.getItem("auth_redirect_pending") === "1";
    setAuthRedirectPending(pending);
  }, []);

  // ✅ Cerrar menú al click afuera
  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!showUserMenu) return;
      const target = e.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [showUserMenu]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false); // Auth listo

      if (sessionStorage.getItem("auth_redirect_pending") === "1") {
        sessionStorage.removeItem("auth_redirect_pending");
        setAuthRedirectPending(false);
      }

      resetUIToDashboard();

      // ❌ ELIMINADO: ensureDefaultAccounts
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setAccounts([]);
      setDataLoading(false); // Si no hay user, no esperamos data
      return;
    }

    // Iniciamos carga de datos
    setDataLoading(true);

    const unsubTrans = subscribeToTransactions(user.uid, setTransactions);

    const unsubAcc = subscribeToAccounts(user.uid, (data) => {
      setAccounts(data);
      setDataLoading(false); // ✅ Datos recibidos
    });

    return () => {
      unsubTrans();
      unsubAcc();
    };
  }, [user]);

  const handleSaveTransaction = async (t: Omit<Transaction, "id">) => {
    if (!user) return;

    try {
      if (editingTransaction) {
        await updateTransaction(user.uid, editingTransaction, t);
        setEditingTransaction(null);
      } else {
        if (!t.accountId && accounts.length > 0) t.accountId = accounts[0].id;
        await addTransaction(user.uid, t);
      }

      if (t.type === "income") triggerSaveAnimation("income");
      else if (t.type === "expense") triggerSaveAnimation("expense");
      else triggerSaveAnimation("transfer");
    } catch (error: any) {
      alert("Error: " + (error?.message || String(error)));
    }
  };

  const handleDeleteTransaction = (t: Transaction) => {
    if (!user) return;
    deleteTransaction(user.uid, t);
  };

  const handleSaveDisplayName = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (!auth.currentUser) return;

    try {
      await updateProfile(auth.currentUser, { displayName: trimmed });
      setUser({ ...auth.currentUser } as User);
      setShowEditName(false);
      setNewName("");
    } catch (e: any) {
      alert("No se pudo actualizar el nombre: " + (e?.message || String(e)));
    }
  };

  const handleResetData = async () => {
    if (!user) return;
    try {
      await resetUserData(user.uid);
      setShowResetConfirm(false);
      setShowUserMenu(false);
      alert(
        "Se han eliminado todos los datos y reseteado los saldos correctamente.",
      );
    } catch (e: any) {
      alert("Error al resetear datos: " + (e?.message || String(e)));
    }
  };

  const handleVoiceTransactions = async (
    geminiTransactions: GeminiTransaction[],
  ) => {
    if (!user) return;

    for (const t of geminiTransactions) {
      const transaction: Omit<Transaction, "id"> = {
        amount: t.amount,
        category: t.category,
        date: new Date().toISOString(),
        type: t.type,
        accountId: t.accountId,
        notes: t.notes,
      };

      try {
        await addTransaction(user.uid, transaction);
      } catch (error) {
        console.error("Error adding voice transaction:", error);
      }
    }

    // Trigger animation for the last one or just refresh
    if (geminiTransactions.length > 0) {
      triggerSaveAnimation(geminiTransactions[0].type);
    }
  };

  // 1. Loading Inicial
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Cargando aplicación...
      </div>
    );
  }

  // 2. Redirect Pending (Login Google)
  if (!user && authRedirectPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white border rounded-2xl px-6 py-4 shadow-sm">
          <p className="font-semibold text-gray-800">
            Completando inicio con Google…
          </p>
          <p className="text-sm text-gray-500 mt-1">Un momento.</p>
        </div>
      </div>
    );
  }

  // 3. Login
  if (!user) return <Login />;

  // 4. ✅ ONBOARDING: Si cargó la data y NO tiene cuentas
  if (!dataLoading && accounts.length === 0) {
    return (
      <Onboarding
        user={user}
        onFinish={() => {
          // Al finalizar, el componente Onboarding guardará las cuentas en Firebase.
          // El suscriptor (unsubAcc) detectará las nuevas cuentas, actualizará el estado 'accounts'
          // y React renderizará automáticamente el Dashboard.
        }}
      />
    );
  }

  // 5. App Principal
  return (
    <div className="min-h-screen bg-gray-50 pb-24 relative">
      <LiquidLoaderOverlay show={showSaveAnimation} variant={saveAnimVariant} />

      {/* BOTÓN DE VOZ */}
      {user && (
        <VoiceButton
          accounts={accounts}
          onTransactionsProcessed={handleVoiceTransactions}
        />
      )}

      {/* HEADER */}
      <div className="bg-white px-4 sm:px-6 py-4 shadow-sm flex justify-between items-center sticky top-0 z-20">
        <h1 className="text-lg sm:text-xl font-bold text-gray-800 truncate">
          Billetera de {user.displayName?.split(" ")[0] || "Usuario"}
        </h1>

        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setShowUserMenu((v) => !v)}
            className="p-2 bg-gray-100 rounded-full hover:bg-gray-200"
            aria-label="Menú de usuario"
          >
            <UserIcon size={20} className="text-gray-700" />
          </button>

          {showUserMenu && (
            <div className="absolute top-12 right-0 w-64 bg-white rounded-xl shadow-2xl border z-30 overflow-hidden">
              <div className="p-4 border-b bg-gray-50">
                <p className="font-bold">{user.displayName || "Usuario"}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  setShowEditName(true);
                  setNewName(user.displayName || "");
                }}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2"
              >
                <Pencil size={16} /> Cambiar nombre
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  setShowResetConfirm(true);
                }}
                className="w-full text-left px-4 py-3 hover:bg-red-50 text-red-600 flex items-center gap-2"
              >
                <Trash2 size={16} /> Resetear datos
              </button>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  setShowLogoutConfirm(true);
                }}
                className="w-full text-left px-4 py-3 text-gray-600 hover:bg-gray-50 flex items-center gap-2 border-t"
              >
                <LogOut size={16} /> Salir
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal: Cambiar nombre */}
      {showEditName && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Cambiar nombre</h3>
              <button
                onClick={() => {
                  setShowEditName(false);
                  setNewName("");
                }}
                aria-label="Cerrar"
              >
                <X className="text-gray-400" />
              </button>
            </div>

            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Tu nombre"
              className="w-full border rounded-xl px-3 py-2 mb-4 outline-none focus:ring-2 focus:ring-blue-200"
            />

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowEditName(false);
                  setNewName("");
                }}
                className="flex-1 py-2 border rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveDisplayName}
                className="flex-1 py-2 bg-blue-600 text-white rounded-xl"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm logout */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">¿Cerrar sesión?</h3>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                aria-label="Cerrar"
              >
                <X className="text-gray-400" />
              </button>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2 border rounded-xl"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  setShowLogoutConfirm(false);
                  setShowUserMenu(false);
                  resetUIToDashboard();
                  await auth.signOut();
                }}
                className="flex-1 py-2 bg-red-600 text-white rounded-xl"
              >
                Salir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Reset Data */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl border-2 border-red-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-red-600 flex items-center gap-2">
                <AlertCircle size={24} /> Zona de Peligro
              </h3>
              <button
                onClick={() => setShowResetConfirm(false)}
                aria-label="Cerrar"
              >
                <X className="text-gray-400" />
              </button>
            </div>

            <p className="text-gray-600 mb-6 text-sm">
              Esta acción <b>eliminará todos tus movimientos</b> y pondrá el
              saldo de todas tus cuentas en <b>$0</b>.
              <br />
              <br />
              <b>No se puede deshacer.</b> ¿Estás seguro?
            </p>

            <div className="flex gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-3 border rounded-xl font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleResetData}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold shadow-lg shadow-red-200"
              >
                Sí, Resetear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONTENIDO PRINCIPAL */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {view === "dashboard" && (
          <Dashboard transactions={transactions} accounts={accounts} />
        )}

        {view === "add" && (
          <div className="py-4">
            <TransactionForm
              onSubmit={handleSaveTransaction}
              onCancel={() => setView("dashboard")}
              accounts={accounts}
              initialData={editingTransaction}
            />
          </div>
        )}

        {view === "accounts" && (
          <AccountsView
            accounts={accounts}
            onAddAccount={async (a) => {
              if (!user) return;
              const { id, ...d } = a;
              await saveAccount(user.uid, d);
            }}
            onUpdateAccount={async (a) => {
              if (!user) return;
              const { id, ...d } = a;
              await updateAccount(user.uid, id, d);
            }}
            onDeleteAccount={async (id) => {
              if (!user) return;
              try {
                await deleteAccount(user.uid, id);
              } catch (e: any) {
                alert(e?.message || String(e));
              }
            }}
          />
        )}

        {view === "history" && (
          <TransactionList
            transactions={transactions}
            accounts={accounts}
            onDelete={handleDeleteTransaction}
            onEdit={(t) => {
              setEditingTransaction(t);
              setView("add");
            }}
          />
        )}
      </div>

      <Navigation
        currentView={view}
        onViewChange={(v) => {
          setView(v);
          setEditingTransaction(null);
          setShowUserMenu(false);
          setShowLogoutConfirm(false);
          setShowResetConfirm(false);
          setShowEditName(false);
        }}
      />
    </div>
  );
}
