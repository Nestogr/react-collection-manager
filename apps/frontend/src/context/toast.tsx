import { useCallback, useRef, useState, type ReactNode } from "react";
import { CircleCheck, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "../components/buttonStyles";
import { ToastContext } from "./toastContext";

interface Toast {
  id: number;
  message: string;
}

const TOAST_MS = 5000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (message: string) => {
      const id = nextId.current++;
      setToasts((current) => [...current, { id, message }]);
      window.setTimeout(() => dismiss(id), TOAST_MS);
    },
    [dismiss]
  );

  return (
    <ToastContext value={notify}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-md border border-rule bg-white px-4 py-3 text-sm text-ink shadow-lg motion-safe:animate-fade-in"
          >
            <CircleCheck size={18} aria-hidden="true" className="shrink-0 text-accent" />
            <span className="min-w-0 break-words">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label={t("common.dismiss")}
              className={buttonStyles.icon}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
