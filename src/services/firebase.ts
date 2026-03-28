import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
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

// 1. Inicializar App
const app = initializeApp(firebaseConfig);

// 2. Obtener Auth (Usamos getAuth estándar para evitar auth/argument-error)
// getAuth maneja automáticamente la persistencia (IndexedDB o localStorage)
export const auth = getAuth(app);

// 3. Inicializar Firestore
export const db = getFirestore(app);