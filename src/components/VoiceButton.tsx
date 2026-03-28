import React, { useState, useRef } from "react";
import {
  Mic,
  MicOff,
  Loader2,
  Save,
  X,
  Bot,
  Sparkles,
  MessageCircle,
  Info,
  Edit2,
} from "lucide-react";
import { Account } from "../types";
import {
  processVoiceInput,
  GeminiTransaction,
  INCOME_CATEGORIES_LIST,
  EXPENSE_CATEGORIES_LIST,
} from "../services/gemini";

interface VoiceButtonProps {
  accounts: Account[];
  onTransactionsProcessed: (transactions: GeminiTransaction[]) => Promise<void>;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({
  accounts,
  onTransactionsProcessed,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [showInstructions, setShowInstructions] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [reviewTransactions, setReviewTransactions] = useState<
    GeminiTransaction[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [editedTranscript, setEditedTranscript] = useState("");
  const [editingTransactionIndex, setEditingTransactionIndex] = useState<
    number | null
  >(null);
  const [editingTransactionData, setEditingTransactionData] =
    useState<GeminiTransaction | null>(null);

  const recognitionRef = useRef<any>(null);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Tu navegador no soporta reconocimiento de voz.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "es-ES";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      setTranscript("");
    };

    recognition.onresult = (event: any) => {
      const last = event.results.length - 1;
      const text = event.results[last][0].transcript;
      setTranscript(text);
      handleProcess(text);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
      setError("Error al reconocer la voz. Inténtalo de nuevo.");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setShowInstructions(false);
  };

  const handleProcess = async (text: string) => {
    if (!text) return;
    setIsProcessing(true);
    setShowReview(true);
    try {
      const transactions = await processVoiceInput(text, accounts);
      setReviewTransactions(transactions);
    } catch (err: any) {
      setError(err.message || "Error al procesar la información.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirm = async () => {
    setIsProcessing(true);
    try {
      await onTransactionsProcessed(reviewTransactions);
      setShowReview(false);
      setReviewTransactions([]);
      setTranscript("");
      setIsEditingTranscript(false);
      setEditingTransactionIndex(null);
    } catch (err: any) {
      setError("No se pudieron guardar algunas transacciones.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      {/* Botón Flotante */}
      <button
        onClick={() => setShowInstructions(true)}
        disabled={isListening || isProcessing}
        className="fixed bottom-20 right-6 w-14 h-14 rounded-full flex items-center justify-center shadow-xl transition-all z-40 bg-blue-600 hover:bg-blue-700 text-white"
      >
        <Mic size={28} />
      </button>

      {/* Modal de Instrucciones */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col items-center p-6 relative">
            <button
              onClick={() => setShowInstructions(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>

            {/* Personaje Amigable */}
            <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mb-6 text-blue-600 animate-bounce">
              <Bot size={48} strokeWidth={1.5} />
            </div>

            <h2 className="text-xl font-bold text-gray-800 mb-2">
              ¡Hola! Soy tu asistente IA
            </h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              Dime qué has gastado o ganado, y yo me encargaré del resto.
            </p>

            {/* Contenedor de Instrucciones */}
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 w-full mb-8">
              <div className="flex items-start gap-3 mb-3">
                <Info size={18} className="text-blue-500 mt-0.5" />
                <p className="text-xs text-blue-700 leading-relaxed font-medium">
                  "Pagué 100.000 de luz en efectivo"
                </p>
              </div>
              <div className="flex items-start gap-3 mb-3">
                <Info size={18} className="text-blue-500 mt-0.5" />
                <p className="text-xs text-blue-700 leading-relaxed font-medium">
                  "Me pagaron el sueldo de 800.000 en el banco"
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Info size={18} className="text-blue-500 mt-0.5" />
                <p className="text-xs text-blue-700 leading-relaxed font-medium">
                  Puedes decir varias cosas a la vez.
                </p>
              </div>
            </div>

            <button
              onClick={startListening}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 shadow-lg hover:bg-blue-700 transition-colors"
            >
              <Mic size={24} />
              Hablar ahora
            </button>
          </div>
        </div>
      )}

      {/* Micrófono Activo Overlay */}
      {isListening && (
        <div className="fixed inset-0 bg-blue-600/95 z-[70] flex flex-col items-center justify-center text-white p-6">
          <div className="relative mb-12">
            <div className="absolute inset-0 bg-white/20 rounded-full animate-ping scale-150" />
            <div className="relative w-32 h-32 bg-white rounded-full flex items-center justify-center text-blue-600">
              <Mic size={64} />
            </div>
          </div>
          <h2 className="text-3xl font-bold mb-4">Te escucho...</h2>
          <p className="text-xl opacity-80 text-center max-w-xs">
            Dime tus ingresos o gastos con total libertad.
          </p>
          <button
            onClick={() => {
              if (recognitionRef.current) recognitionRef.current.stop();
              setIsListening(false);
            }}
            className="mt-20 px-8 py-3 bg-red-500 text-white rounded-full font-bold shadow-xl flex items-center gap-2"
          >
            <MicOff size={20} />
            Detener
          </button>
        </div>
      )}

      {/* Modal de Revisión */}
      {showReview && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="p-5 border-b flex justify-between items-center bg-gray-50">
              <div className="flex items-center gap-2">
                <Sparkles size={20} className="text-amber-500" />
                <h3 className="font-bold text-gray-800">IA Analizando</h3>
              </div>
              <button
                onClick={() => setShowReview(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1">
              {isProcessing && reviewTransactions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-4">
                  <div className="relative">
                    <Loader2
                      className="animate-spin text-blue-600"
                      size={56}
                      strokeWidth={3}
                    />
                    <Bot
                      className="absolute inset-0 m-auto text-blue-400"
                      size={24}
                    />
                  </div>
                  <p className="text-gray-600 font-bold text-center text-lg">
                    Procesando tus palabras...
                  </p>
                  <p className="text-sm text-gray-400 italic text-center px-4">
                    "{transcript}"
                  </p>
                </div>
              ) : error ? (
                <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-sm border border-red-100 flex flex-col items-center gap-3">
                  <Info size={24} />
                  <p className="text-center font-medium">{error}</p>
                  <button
                    onClick={() => setShowReview(false)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold mt-2"
                  >
                    Reintentar
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-3 items-start bg-gray-50 p-4 rounded-2xl border border-gray-100 mb-6">
                    <MessageCircle
                      size={20}
                      className="text-blue-500 mt-1 flex-shrink-0"
                    />
                    {isEditingTranscript ? (
                      <div className="flex-1">
                        <textarea
                          value={editedTranscript}
                          onChange={(e) => setEditedTranscript(e.target.value)}
                          className="w-full text-sm text-gray-700 p-3 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none mb-2 min-h-[80px]"
                          placeholder="Escribe tu corrección aquí..."
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setIsEditingTranscript(false)}
                            className="px-4 py-2 text-xs font-bold text-gray-500 hover:bg-gray-200 rounded-lg transition-colors"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => {
                              setIsEditingTranscript(false);
                              setTranscript(editedTranscript);
                              handleProcess(editedTranscript);
                            }}
                            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm"
                          >
                            <Sparkles size={14} />
                            Re-analizar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex justify-between items-start gap-2">
                        <p className="text-sm text-gray-600 italic leading-relaxed">
                          "{transcript}"
                        </p>
                        <button
                          onClick={() => {
                            setEditedTranscript(transcript);
                            setIsEditingTranscript(true);
                          }}
                          className="text-gray-400 hover:text-blue-600 p-1.5 rounded-lg hover:bg-blue-50 transition-colors flex-shrink-0"
                          title="Editar texto"
                        >
                          <Edit2 size={16} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">
                      Transacciones Identificadas
                    </p>
                    {reviewTransactions.map((t, idx) => {
                      const account = accounts.find(
                        (a) => a.id === t.accountId,
                      );

                      if (editingTransactionIndex === idx) {
                        return (
                          <div
                            key={idx}
                            className="p-4 rounded-2xl border border-blue-300 bg-blue-50 shadow-sm flex flex-col gap-3"
                          >
                            <div className="flex gap-2">
                              <select
                                value={
                                  editingTransactionData?.type || "expense"
                                }
                                onChange={(e) =>
                                  setEditingTransactionData((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          type: e.target.value as
                                            | "income"
                                            | "expense",
                                        }
                                      : null,
                                  )
                                }
                                className="flex-1 p-2 border border-gray-300 rounded-lg text-sm bg-white"
                              >
                                <option value="income">Ingreso</option>
                                <option value="expense">Gasto</option>
                              </select>
                              <input
                                type="number"
                                value={editingTransactionData?.amount || 0}
                                onChange={(e) =>
                                  setEditingTransactionData((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          amount: Number(e.target.value),
                                        }
                                      : null,
                                  )
                                }
                                className="flex-1 p-2 border border-gray-300 rounded-lg text-sm bg-white"
                                placeholder="Monto"
                              />
                            </div>

                            <input
                              type="date"
                              value={editingTransactionData?.date || ""}
                              onChange={(e) =>
                                setEditingTransactionData((prev) =>
                                  prev
                                    ? { ...prev, date: e.target.value }
                                    : null,
                                )
                              }
                              className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                            />

                            <select
                              value={editingTransactionData?.category || ""}
                              onChange={(e) =>
                                setEditingTransactionData((prev) =>
                                  prev
                                    ? { ...prev, category: e.target.value }
                                    : null,
                                )
                              }
                              className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                            >
                              <option value="">Seleccionar categoría</option>
                              {(editingTransactionData?.type === "income"
                                ? INCOME_CATEGORIES_LIST
                                : EXPENSE_CATEGORIES_LIST
                              ).map((cat) => (
                                <option key={cat} value={cat}>
                                  {cat}
                                </option>
                              ))}
                            </select>

                            <select
                              value={editingTransactionData?.accountId || ""}
                              onChange={(e) =>
                                setEditingTransactionData((prev) =>
                                  prev
                                    ? { ...prev, accountId: e.target.value }
                                    : null,
                                )
                              }
                              className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                            >
                              <option value="">Seleccionar cuenta</option>
                              {accounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                  {acc.name}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={editingTransactionData?.notes || ""}
                              onChange={(e) =>
                                setEditingTransactionData((prev) =>
                                  prev
                                    ? { ...prev, notes: e.target.value }
                                    : null,
                                )
                              }
                              className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                              placeholder="Notas (opcional)"
                            />

                            <div className="flex justify-end gap-2 mt-2">
                              <button
                                onClick={() => {
                                  setEditingTransactionIndex(null);
                                  setEditingTransactionData(null);
                                }}
                                className="px-4 py-2 text-xs font-bold text-gray-500 hover:bg-gray-200 rounded-lg transition-colors"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => {
                                  if (editingTransactionData) {
                                    const newTransactions = [
                                      ...reviewTransactions,
                                    ];
                                    newTransactions[idx] =
                                      editingTransactionData;
                                    setReviewTransactions(newTransactions);
                                    setEditingTransactionIndex(null);
                                    setEditingTransactionData(null);
                                  }
                                }}
                                className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg flex items-center gap-2 hover:bg-blue-700 transition-colors shadow-sm"
                              >
                                Guardar
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={idx}
                          className="p-4 rounded-2xl border border-gray-100 bg-white shadow-sm flex items-center justify-between group hover:border-blue-200 transition-colors"
                        >
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter ${
                                    t.type === "income"
                                      ? "bg-green-100 text-green-700"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {t.type === "income" ? "Ingreso" : "Gasto"}
                                </span>
                                <span className="text-xs text-gray-500 font-bold">
                                  {t.category}
                                </span>
                              </div>
                              <button
                                onClick={() => {
                                  setEditingTransactionIndex(idx);
                                  setEditingTransactionData(t);
                                }}
                                className="text-gray-400 hover:text-blue-600 p-2 rounded-lg hover:bg-blue-50 transition-colors flex-shrink-0 opacity-0 group-hover:opacity-100"
                                title="Editar transacción"
                              >
                                <Edit2 size={18} />
                              </button>
                            </div>
                            <p className="text-xl font-black text-gray-800">
                              {new Intl.NumberFormat("es-AR", {
                                style: "currency",
                                currency: "ARS",
                                minimumFractionDigits: 0,
                              }).format(t.amount)}
                            </p>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-gray-400 flex items-center gap-1">
                                en{" "}
                                <span className="text-gray-600 font-bold">
                                  {account?.name || "Cuenta Principal"}
                                </span>
                              </p>
                              <p className="text-xs text-gray-500 font-semibold">
                                {new Date(t.date).toLocaleDateString("es-AR")}
                              </p>
                            </div>
                            {t.notes && (
                              <p className="text-[10px] text-gray-400 mt-1 italic border-l-2 border-gray-100 pl-2">
                                {t.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-5 border-t flex gap-3 bg-white">
              <button
                onClick={() => setShowReview(false)}
                className="flex-1 py-4 border border-gray-200 rounded-2xl font-bold text-gray-500 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirm}
                disabled={isProcessing || reviewTransactions.length === 0}
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg hover:bg-blue-700 disabled:bg-blue-300 transition-all"
              >
                {isProcessing ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <Save size={20} />
                )}
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
