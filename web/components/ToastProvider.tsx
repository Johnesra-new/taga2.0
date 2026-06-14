"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { Leaf, CheckCircle2, XCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (message: string, type: ToastType = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-3 pointer-events-none w-full max-w-sm px-4">
        {toasts.map((toast) => (
          <div 
            key={toast.id} 
            className="pointer-events-auto bg-white/90 backdrop-blur-md border border-gray-100 rounded-3xl shadow-2xl p-4 flex items-start gap-3 w-full animate-[slideDown_0.3s_ease-out_forwards]"
            style={{
              animation: "slideDown 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards"
            }}
          >
            {/* Icon */}
            <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
              toast.type === 'success' ? 'bg-taniga-mint text-taniga-emerald' : 
              toast.type === 'error' ? 'bg-red-50 text-red-500' : 
              'bg-blue-50 text-blue-500'
            }`}>
              {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : 
               toast.type === 'error' ? <XCircle className="w-5 h-5" /> : 
               <Info className="w-5 h-5" />}
            </div>
            
            {/* Message */}
            <div className="flex-1 pt-0.5">
              <div className="flex items-center gap-1 mb-1">
                <Leaf className="w-3 h-3 text-taniga-emerald" />
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Taniga Info</span>
              </div>
              <p className="text-sm font-bold text-gray-800 leading-snug">{toast.message}</p>
            </div>
            
            {/* Close */}
            <button 
              onClick={() => removeToast(toast.id)} 
              className="text-gray-400 hover:text-gray-800 p-1 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}} />
    </ToastContext.Provider>
  );
};
