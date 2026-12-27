import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type { ToastMessage } from "../types/filolog";

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-5 right-4 sm:right-6 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const style =
          toast.type === "success"
            ? "bg-forest text-ivory border-gold/50"
            : toast.type === "error"
            ? "bg-burgundy text-ivory border-gold-light/40"
            : "bg-ivory-light text-ink border-gold/50";

        const Icon =
          toast.type === "success"
            ? CheckCircle2
            : toast.type === "error"
            ? AlertCircle
            : Info;

        return (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-sm border shadow-lg text-sm leading-snug animate-view-enter ${style}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="flex-1 font-medium">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="opacity-75 hover:opacity-100 cursor-pointer p-0.5 shrink-0"
              aria-label="Bildirishnomani yopish"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
