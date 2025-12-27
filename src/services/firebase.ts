import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Configuración de tu proyecto "finanzas-juanjesus"
const firebaseConfig = {
  apiKey: "AIzaSyCBcdqjp2ZgqUMiBU-wcjg42J92qLgbIec",
  authDomain: "finanzas-juanjesus.firebaseapp.com",
  projectId: "finanzas-juanjesus",
  storageBucket: "finanzas-juanjesus.firebasestorage.app",
  messagingSenderId: "39207422706",
  appId: "1:39207422706:web:577135c3f65f9503ff9e6b",
  measurementId: "G-BC96GGVGEM",
};

const app = initializeApp(firebaseConfig);

// ✅ Auth con persistencia robusta (mejor en iOS)
// - indexedDBLocalPersistence (preferida)
// - browserLocalPersistence (fallback)
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
});

export const db = getFirestore(app);
