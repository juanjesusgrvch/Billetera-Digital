import { GoogleGenerativeAI } from "@google/generative-ai";
import { Account } from "../types";

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

const INCOME_CATEGORIES = [
  "💰 Otros Ingresos",
  "💼 Sueldo",
  "📈 Ventas",
  "🛠️ Trabajos Extra",
  "💹 Inversiones",
  "🎁 Regalos",
];

const EXPENSE_CATEGORIES = [
  "💸 Otros Gastos",
  "🏠 Vivienda",
  "🛒 Supermercado",
  "🍽️ Comida fuera",
  "💡 Servicios",
  "🚌 Transporte",
  "💊 Salud",
  "🎉 Ocio",
  "📚 Educación",
  "👕 Ropa",
  "🏦 Impuestos",
  "🔧 Mantenimiento",
  "🐾 Mascotas",
];

export interface GeminiTransaction {
  amount: number;
  type: "income" | "expense";
  category: string;
  accountId: string;
  notes: string;
  date: string; // ISO format (YYYY-MM-DD)
}

export const INCOME_CATEGORIES_LIST = INCOME_CATEGORIES;
export const EXPENSE_CATEGORIES_LIST = EXPENSE_CATEGORIES;

export const processVoiceInput = async (
  text: string,
  accounts: Account[],
): Promise<GeminiTransaction[]> => {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const today = new Date().toISOString().split("T")[0];

  const accountsContext = accounts
    .map((a) => `- ID: ${a.id}, Nombre: ${a.name}, Saldo actual: ${a.balance}`)
    .join("\n");
  const incomeCats = INCOME_CATEGORIES.join(", ");
  const expenseCats = EXPENSE_CATEGORIES.join(", ");

  const prompt = `
Eres un asistente de finanzas personales. Tu tarea es analizar un texto hablado por el usuario y extraer una lista de transacciones (ingresos o gastos).

Fecha de hoy: ${today}
Interpreta referencias de tiempo relativo como "ayer", "hace 3 días", "mañana", etc.

Contexto del usuario:
Cuentas disponibles:
${accountsContext}

Categorías de Ingreso: ${incomeCats}
Categorías de Gasto: ${expenseCats}

Reglas:
1. Identifica si es un ingreso (me pagaron, recibí, gané) o un gasto (gasté, compré, pagué, utilicé).
2. Extrae el monto numérico exacto.
3. Elige la categoría que mejor se ajuste de las listas proporcionadas. Si no hay una clara, usa "💰 Otros Ingresos" o "💸 Otros Gastos".
4. Identifica de qué cuenta se debita o acredita. Si el usuario no menciona una cuenta explícitamente, intenta inferirla o usa la cuenta con más saldo. Si ninguna cuenta posee el saldo mencionado o no se puede inferir, arroja error de reconocimiento, faltan datos.
5. El usuario puede mencionar varias transacciones en un solo texto.
6. El usuario puede mencionar mas detalles acerca de una transacción, como por ejemplo: "Me pagaron el sueldo $700.000, pero me lo dividieron en dos pagos, $500.000 a mi cuenta de banco y $200.000 a mi cuenta de efectivo. Además, gasté $50.000 en comida fuera y $30.000 en transporte." En este caso, debes extraer 4 transacciones distintas, cada una con su monto, categoría, tipo y cuenta correspondiente.
7. IMPORTANTE: Si el usuario menciona una referencia de tiempo (ayer, hace 3 días, mañana, hoy), asigna esa fecha a la transacción. Si NO menciona fecha, usa la fecha de hoy (${today}). Devuelve las fechas en formato ISO YYYY-MM-DD.
8. Devuelve ÚNICAMENTE un JSON válido que sea un array de objetos con este formato:
   [
     {
       "amount": number,
       "type": "income" | "expense",
       "category": string (debe ser una de las proporcionadas),
       "accountId": string (el ID de la cuenta),
       "date": string (fecha en formato ISO YYYY-MM-DD, inferida del texto o como hoy ${today}),
       "notes": string (un breve resumen de lo que el usuario dijo para esta transacción)
     }
   ]

Texto del usuario: "${text}"
`;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const textResponse = response.text();
    const startIdx = textResponse.indexOf("[");
    const endIdx = textResponse.lastIndexOf("]");
    if (startIdx === -1 || endIdx === -1) {
      throw new Error("No se pudo extraer JSON válido.");
    }
    const jsonString = textResponse.substring(startIdx, endIdx + 1);
    const transactions = JSON.parse(jsonString) as GeminiTransaction[];

    // Ensure all transactions have valid dates, fallback to today if missing
    return transactions.map((t) => ({
      ...t,
      date: t.date || today,
    }));
  } catch (error) {
    console.error("Error processing voice input with Gemini:", error);
    throw new Error(
      "No se pudo procesar la información por voz o faltan datos. Inténtalo de nuevo.",
    );
  }
};
