import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/pantry';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-18 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;
        const accentClass =
          toast.type === 'success'
            ? 'text-[#2E6F40]'
            : toast.type === 'error'
              ? 'text-[#B91C1C]'
              : 'text-[#6E655F]';

        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-start gap-3 bg-[#FFFFFF] border border-[#EBE3D5] rounded-2xl px-4 py-3 shadow-lg text-sm text-[#241E1A]"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${accentClass}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#6E655F] hover:text-[#241E1A] p-0.5 rounded-full transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
