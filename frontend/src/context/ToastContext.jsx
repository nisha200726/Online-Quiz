import { createContext, useCallback, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export const ToastContext = createContext(null);

const VARIANT_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-slate-800 shadow-lg shadow-emerald-950/5',
    badge: 'bg-emerald-100 text-emerald-600',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-rose-200 bg-white text-slate-800 shadow-lg shadow-rose-950/5',
    badge: 'bg-rose-100 text-rose-600',
    Icon: AlertCircle,
  },
  warning: {
    container: 'border-amber-200 bg-white text-slate-800 shadow-lg shadow-amber-950/5',
    badge: 'bg-amber-100 text-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    container: 'border-indigo-200 bg-white text-slate-800 shadow-lg shadow-indigo-950/5',
    badge: 'bg-indigo-100 text-indigo-600',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({
      showToast,
      success: (msg, duration) => showToast(msg, 'success', duration),
      error: (msg, duration) => showToast(msg, 'error', duration),
      warning: (msg, duration) => showToast(msg, 'warning', duration),
      info: (msg, duration) => showToast(msg, 'info', duration),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.type] || VARIANT_STYLES.info;
          const Icon = style.Icon;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto animate-slide-in flex items-start gap-3 rounded-xl border p-3.5 ${style.container}`}
              role="status"
            >
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${style.badge}`}>
                <Icon className="h-4 w-4" />
              </span>
              <p className="flex-1 text-sm font-medium leading-snug text-slate-700">{toast.message}</p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
