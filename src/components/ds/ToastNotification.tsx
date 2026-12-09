import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useNovixStore } from '../../store/useNovixStore';

export const ToastNotification: React.FC = () => {
  const toasts = useNovixStore((s) => s.toasts);
  const dismissToast = useNovixStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="fixed top-4 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-50 flex flex-col gap-2 pointer-events-none pt-safe"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
                ? AlertCircle
                : Info;
          const iconColor =
            toast.type === 'success'
              ? 'text-[#00D99A]'
              : toast.type === 'error'
                ? 'text-[#FCA5A5]'
                : 'text-[#70F0C2]';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto novix-glass-rich rounded-xl px-4 py-3 flex items-start gap-3"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#F7F5EF]">{toast.title}</p>
                {toast.message && (
                  <p className="text-xs text-[#9EAD9F] mt-0.5 leading-relaxed">{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="p-1 text-[#9EAD9F] hover:text-[#F7F5EF] rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
