import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "./buttonStyles";

interface UnsavedChangesDialogProps {
  onStay: () => void;
  onLeave: () => void;
}

export function UnsavedChangesDialog({ onStay, onLeave }: UnsavedChangesDialogProps) {
  const { t } = useTranslation();
  const stayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stayRef.current?.focus();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-title"
        aria-describedby="unsaved-description"
        onKeyDown={(event) => {
          if (event.key === "Escape") onStay();
        }}
        className="flex w-full max-w-md flex-col gap-4 rounded-lg border border-rule bg-white p-6 shadow-xl"
      >
        <h2 id="unsaved-title" className="text-lg font-semibold text-ink">
          {t("unsaved.title")}
        </h2>
        <p id="unsaved-description" className="text-muted">
          {t("unsaved.description")}
        </p>
        <div className="flex flex-wrap gap-2">
          <button ref={stayRef} type="button" onClick={onStay} className={buttonStyles.primary}>
            {t("unsaved.stay")}
          </button>
          <button type="button" onClick={onLeave} className={buttonStyles.danger}>
            {t("unsaved.leave")}
          </button>
        </div>
      </div>
    </div>
  );
}
