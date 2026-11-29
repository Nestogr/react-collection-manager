import { useTranslation } from "react-i18next";
import { buttonStyles } from "./buttonStyles";

interface RetryAlertProps {
  message: string;
  onRetry: () => void;
  compact?: boolean;
}

export function RetryAlert({ message, onRetry, compact = false }: RetryAlertProps) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className={
        compact
          ? "flex flex-col items-start gap-2"
          : "flex flex-col items-start gap-3 rounded-lg border border-rule p-5"
      }
    >
      <p className={compact ? "text-sm text-ink" : "text-ink"}>{message}</p>
      <button type="button" onClick={onRetry} className={buttonStyles.secondary}>
        {t("common.tryAgain")}
      </button>
    </div>
  );
}
