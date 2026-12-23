import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'success') => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-20 lg:bottom-5 right-4 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'error'
              ? AlertCircle
              : toast.type === 'info'
                ? Info
                : CheckCircle2;
          const colors =
            toast.type === 'error'
              ? 'bg-white dark:bg-[#19231D] border-[#F8B4B4] dark:border-[#7F1D1D] text-[#991B1B] dark:text-[#FCA5A5]'
              : toast.type === 'info'
                ? 'bg-white dark:bg-[#19231D] border-[#C9D8CC] dark:border-[#2C4536] text-[#123D2A] dark:text-[#D1E8D8]'
                : 'bg-[#123D2A] border-[#1F5C41] text-white';

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto animate-toast-enter flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-[13px] ${colors}`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  toast.type === 'success' ? 'text-[#C6F36B]' : ''
                }`}
              />
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 p-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F36B]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
