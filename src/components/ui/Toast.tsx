import { CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  message: string;
}

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastMessage | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 animate-slide-up flex items-center gap-2.5 bg-on-surface text-white text-[13px] font-medium px-4 py-2.5 rounded-md shadow-lg border border-white/10 max-w-sm"
    >
      <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" aria-hidden="true" />
      <span className="leading-snug">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-1 text-white/70 hover:text-white transition-colors p-0.5 rounded"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
