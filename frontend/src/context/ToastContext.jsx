import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ type = 'info', title, message, duration = 4000 }) => {
      const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
      const newToast = { id, type, title, message };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (message, title = 'Success') => addToast({ type: 'success', title, message }),
    error: (message, title = 'Error') => addToast({ type: 'error', title, message }),
    warning: (message, title = 'Attention') => addToast({ type: 'warning', title, message }),
    info: (message, title = 'Information') => addToast({ type: 'info', title, message }),
  };

  const getToastStyles = (type) => {
    switch (type) {
      case 'success':
        return {
          icon: CheckCircle2,
          border: 'border-teal-500/40',
          bg: 'bg-white',
          iconColor: 'text-teal-600',
          badgeBg: 'bg-teal-50',
          titleColor: 'text-slate-900',
          progress: 'bg-teal-500',
        };
      case 'error':
        return {
          icon: AlertCircle,
          border: 'border-rose-500/40',
          bg: 'bg-white',
          iconColor: 'text-rose-600',
          badgeBg: 'bg-rose-50',
          titleColor: 'text-slate-900',
          progress: 'bg-rose-500',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          border: 'border-amber-500/40',
          bg: 'bg-white',
          iconColor: 'text-amber-600',
          badgeBg: 'bg-amber-50',
          titleColor: 'text-slate-900',
          progress: 'bg-amber-500',
        };
      case 'info':
      default:
        return {
          icon: Info,
          border: 'border-blue-500/40',
          bg: 'bg-white',
          iconColor: 'text-blue-600',
          badgeBg: 'bg-blue-50',
          titleColor: 'text-slate-900',
          progress: 'bg-blue-500',
        };
    }
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast Notification Container */}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => {
          const style = getToastStyles(t.type);
          const Icon = style.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-xl ${style.bg} ${style.border} transition-all duration-300 animate-fade-in`}
              style={{
                boxShadow: '0 10px 25px -5px rgba(10, 37, 64, 0.12), 0 8px 10px -6px rgba(10, 37, 64, 0.08)',
              }}
            >
              <div className={`p-2 rounded-lg ${style.badgeBg} ${style.iconColor} shrink-0`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                {t.title && (
                  <h4 className={`text-xs font-bold leading-tight ${style.titleColor}`}>
                    {t.title}
                  </h4>
                )}
                <p className="text-xs text-slate-600 mt-0.5 leading-snug break-words">
                  {t.message}
                </p>
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Return fallback in case used outside provider
    return {
      success: (msg) => console.log('Toast [success]:', msg),
      error: (msg) => console.error('Toast [error]:', msg),
      warning: (msg) => console.warn('Toast [warning]:', msg),
      info: (msg) => console.info('Toast [info]:', msg),
    };
  }
  return context;
}
