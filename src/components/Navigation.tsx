import React from "react";
import { LayoutDashboard, PlusCircle, History, Wallet } from "lucide-react";

interface NavigationProps {
  currentView: "dashboard" | "add" | "history" | "accounts";
  onViewChange: (view: "dashboard" | "add" | "history" | "accounts") => void;
}

export const Navigation: React.FC<NavigationProps> = ({ currentView, onViewChange }) => {
  const getButtonClass = (view: string) =>
    `flex flex-col items-center justify-center w-full h-full space-y-1 ${
      currentView === view ? "text-blue-600" : "text-gray-400 hover:text-gray-600"
    }`;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 h-16 pb-safe z-30">
      <div className="flex justify-around items-center h-full max-w-6xl mx-auto px-2">
        <button onClick={() => onViewChange("dashboard")} className={getButtonClass("dashboard")}>
          <LayoutDashboard size={24} />
          <span className="text-[10px] font-medium">Inicio</span>
        </button>

        <button onClick={() => onViewChange("add")} className={getButtonClass("add")}>
          <PlusCircle size={24} />
          <span className="text-[10px] font-medium">Agregar</span>
        </button>

        <button onClick={() => onViewChange("history")} className={getButtonClass("history")}>
          <History size={24} />
          <span className="text-[10px] font-medium">Historial</span>
        </button>

        <button onClick={() => onViewChange("accounts")} className={getButtonClass("accounts")}>
          <Wallet size={24} />
          <span className="text-[10px] font-medium">Cuentas</span>
        </button>
      </div>
    </div>
  );
};
