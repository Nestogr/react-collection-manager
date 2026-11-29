import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { errorClass, labelClass } from "./formStyles";

interface FieldProps {
  id: string;
  label: string;
  optional?: boolean;
  error?: string | null;
  children: ReactNode;
}

export function Field({ id, label, optional = false, error, children }: FieldProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={labelClass}>
        {label} {optional && <span className="font-normal text-muted">{t("common.optional")}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className={errorClass}>
          {error}
        </p>
      )}
    </div>
  );
}
