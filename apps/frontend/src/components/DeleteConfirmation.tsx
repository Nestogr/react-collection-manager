import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { Collapse } from "./Collapse";
import { buttonStyles } from "./buttonStyles";
import { errorClass } from "./formStyles";

interface DeleteConfirmationProps {
  open: boolean;
  name: string;
  message: string;
  confirmLabel: string;
  error: string | null;
  isDeleting: boolean;
  cancelButtonRef: Ref<HTMLButtonElement>;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmation({
  open,
  name,
  message,
  confirmLabel,
  error,
  isDeleting,
  cancelButtonRef,
  onConfirm,
  onCancel,
}: DeleteConfirmationProps) {
  const { t } = useTranslation();
  return (
    <Collapse open={open}>
      <div className="pt-4">
        <div
          role="group"
          aria-label={t("common.confirmDeleteName", { name })}
          className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4"
        >
          <p className="text-sm text-ink">{message}</p>
          {error && (
            <p role="alert" className={errorClass}>
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isDeleting}
              onClick={onConfirm}
              className={buttonStyles.danger}
            >
              {isDeleting ? t("common.deleting") : confirmLabel}
            </button>
            <button
              ref={cancelButtonRef}
              type="button"
              disabled={isDeleting}
              onClick={onCancel}
              className={buttonStyles.secondary}
            >
              {t("common.keepIt")}
            </button>
          </div>
        </div>
      </div>
    </Collapse>
  );
}
