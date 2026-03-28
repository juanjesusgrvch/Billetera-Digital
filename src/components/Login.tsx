import React, { useEffect, useMemo, useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "../services/firebase";
import { LogIn, Wallet, Mail, Lock, AlertCircle } from "lucide-react";

const humanAuthError = (err: any) => {
  const code = err?.code || "";
  console.error("🔥 Error de Auth:", code, err.message);

  if (code === "auth/unauthorized-domain") {
    return "Dominio no autorizado. Agregá tu dominio en Firebase Console.";
  }
  if (code === "auth/popup-blocked") return "El navegador bloqueó la ventana. Permití los popups.";
  if (code === "auth/popup-closed-by-user") return "Cerraste la ventana antes de terminar.";
  if (code === "auth/invalid-credential") return "Credenciales inválidas.";
  if (code === "auth/email-already-in-use") return "Este correo ya está registrado.";
  if (code === "auth/weak-password") return "La contraseña es muy débil.";
  if (code === "auth/user-disabled") return "Esta cuenta ha sido deshabilitada.";
  
  return err?.message || "Ocurrió un error al iniciar sesión.";
};

export const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const provider = useMemo(() => {
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ prompt: "select_account" });
    return p;
  }, []);

  // Limpieza de posibles redirects anteriores fallidos
  useEffect(() => {
    getRedirectResult(auth).catch(() => {
      // Ignoramos errores de redirects viejos
    });
  }, []);

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      // ✅ FIX iOS: Usamos Popup en lugar de Redirect.
      // En iOS 16+, el Redirect suele fallar por bloqueo de cookies de terceros (ITP).
      // El Popup abre una pestaña segura que iOS maneja mejor.
      await signInWithPopup(auth, provider);
      // El onAuthStateChanged en App.tsx detectará el login exitoso.
    } catch (err: any) {
      setLoading(false);
      setError(humanAuthError(err));
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(humanAuthError(err));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-900 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-8 pb-6 text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4 shadow-sm">
            <Wallet className="text-blue-600" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Mi Billetera</h1>
          <p className="text-gray-500 mt-2">Gestiona tus finanzas en la nube</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-4 mx-8 rounded-xl border border-red-100 mb-4 flex gap-2 items-start animate-pulse">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="px-8 pb-8">
          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className={`w-full bg-white border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl flex items-center justify-center gap-3 hover:bg-gray-50 transition-colors mb-6 shadow-sm active:scale-95 duration-200 ${
              loading ? "opacity-60 cursor-not-allowed" : ""
            }`}
          >
            {loading ? (
              <span className="text-sm">Conectando...</span>
            ) : (
              <>
                <img
                  src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                  alt="Google"
                  className="w-5 h-5"
                />
                Continuar con Google
              </>
            )}
          </button>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-white text-gray-400 font-medium">O usa tu correo</span>
            </div>
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 text-gray-400" size={20} />
              <input
                type="email"
                placeholder="Correo electrónico"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-gray-400"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-3.5 text-gray-400" size={20} />
              <input
                type="password"
                placeholder="Contraseña"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all placeholder:text-gray-400"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-blue-500/30 flex items-center justify-center gap-2 active:scale-95 duration-200 ${
                loading ? "opacity-70 cursor-not-allowed" : ""
              }`}
            >
              <LogIn size={20} />
              <span>{isRegistering ? "Registrarse" : "Iniciar Sesión"}</span>
            </button>
          </form>

          <div className="text-center mt-6">
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="text-sm text-blue-600 hover:text-blue-800 font-semibold"
              disabled={loading}
            >
              {isRegistering
                ? "¿Ya tienes cuenta? Inicia sesión"
                : "¿No tienes cuenta? Regístrate gratis"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};