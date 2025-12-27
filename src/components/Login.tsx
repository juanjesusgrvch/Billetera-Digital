import React, { useEffect, useMemo, useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  getRedirectResult,
} from "firebase/auth";
import { auth } from "../services/firebase";
import { LogIn, Wallet, Mail, Lock } from "lucide-react";

const isProbablyIOS = () => {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
};

const hasOAuthRedirectParams = () => {
  if (typeof window === "undefined") return false;
  const qs = new URLSearchParams(window.location.search);
  // en OAuth suelen venir code/state (y a veces error/params extra)
  return qs.has("code") || qs.has("state") || qs.has("error");
};

const humanAuthError = (err: any) => {
  const code = err?.code || "";

  if (code === "auth/unauthorized-domain") {
    return "Dominio no autorizado en Firebase. Agregá tu dominio en Authentication → Settings → Authorized domains.";
  }
  if (code === "auth/network-request-failed") return "Error de red. Probá con otra conexión.";
  if (code === "auth/popup-blocked") return "El popup fue bloqueado. Probá el modo redirección.";
  if (code === "auth/popup-closed-by-user") return "Cerraste el popup antes de terminar.";

  // ✅ este es el que te molesta en localhost cuando no hay redirect pendiente
  if (code === "auth/argument-error") {
    return ""; // lo ignoramos silenciosamente
  }

  return err?.message || "Error al iniciar sesión.";
};

export const Login: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState("");

  // ✅ mientras vuelve del redirect (muy común en iOS)
  const [redirectLoading, setRedirectLoading] = useState(false);

  const provider = useMemo(() => {
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ prompt: "select_account" });
    return p;
  }, []);

  // ✅ SOLO completar redirect si realmente hay uno pendiente
  useEffect(() => {
    let alive = true;

    const pending =
      (typeof window !== "undefined" &&
        sessionStorage.getItem("auth_redirect_pending") === "1") ||
      hasOAuthRedirectParams();

    if (!pending) return;

    (async () => {
      try {
        if (!alive) return;
        setRedirectLoading(true);

        // Si hay resultado, App.tsx (onAuthStateChanged) se va a disparar.
        await getRedirectResult(auth);

        if (!alive) return;
        sessionStorage.removeItem("auth_redirect_pending");
      } catch (e: any) {
        if (!alive) return;

        const msg = humanAuthError(e);
        // si msg es vacío (argument-error), no mostramos nada
        if (msg) setError(msg);
      } finally {
        if (alive) setRedirectLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const handleGoogleLogin = async () => {
    setError("");

    try {
      // iOS: redirect suele ser más estable
      if (isProbablyIOS()) {
        setRedirectLoading(true);
        sessionStorage.setItem("auth_redirect_pending", "1");
        await signInWithRedirect(auth, provider);
        return;
      }

      // Desktop: popup
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      const code = err?.code || "";

      // Popup bloqueado → fallback a redirect
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request"
      ) {
        try {
          setRedirectLoading(true);
          sessionStorage.setItem("auth_redirect_pending", "1"); // ✅ IMPORTANTE
          await signInWithRedirect(auth, provider);
          return;
        } catch (e2: any) {
          setRedirectLoading(false);
          const msg = humanAuthError(e2);
          if (msg) setError(msg);
          return;
        }
      }

      setRedirectLoading(false);
      const msg = humanAuthError(err);
      if (msg) setError(msg);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      if (isRegistering) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      let msg = err?.message || "Error";
      if (err?.code === "auth/invalid-credential") msg = "Credenciales inválidas.";
      if (err?.code === "auth/email-already-in-use") msg = "Este correo ya está registrado.";
      if (err?.code === "auth/weak-password") msg = "La contraseña debe tener al menos 6 caracteres.";
      setError(msg);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-900 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        <div className="p-8 pb-6 text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <Wallet className="text-blue-600" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Mi Billetera</h1>
          <p className="text-gray-500 mt-2">Gestiona tus finanzas en la nube</p>
        </div>

        {redirectLoading && (
          <div className="mx-8 mb-4 bg-blue-50 text-blue-700 text-sm p-3 rounded-lg border border-blue-100">
            Completando inicio con Google...
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-3 mx-8 rounded-lg border border-red-100 mb-4">
            {error}
          </div>
        )}

        <div className="px-8 pb-8">
          <button
            onClick={handleGoogleLogin}
            disabled={redirectLoading}
            className={`w-full bg-white border border-gray-300 text-gray-700 font-semibold py-2.5 rounded-xl flex items-center justify-center gap-2 hover:bg-gray-50 transition-colors mb-6 shadow-sm ${
              redirectLoading ? "opacity-60 cursor-not-allowed" : ""
            }`}
          >
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt="Google"
              className="w-5 h-5"
            />
            Continuar con Google
          </button>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">O usa tu correo</span>
            </div>
          </div>

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="email"
                placeholder="Correo electrónico"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="password"
                placeholder="Contraseña"
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-500/30"
            >
              <span className="flex items-center justify-center space-x-2">
                <LogIn size={20} />
                <span>{isRegistering ? "Registrarse" : "Iniciar Sesión"}</span>
              </span>
            </button>
          </form>

          <div className="text-center mt-6">
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              className="text-sm text-blue-600 hover:text-blue-800 font-medium"
            >
              {isRegistering ? "¿Ya tienes cuenta? Inicia sesión" : "¿No tienes cuenta? Regístrate"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
