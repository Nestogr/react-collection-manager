import { Check, Circle } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface BacklogToggleProps {
  itemName: string;
  attributeName: string;
  done: boolean;
  saving: boolean;
  onToggle: () => void;
  className?: string;
}

export function BacklogToggle({
  itemName,
  attributeName,
  done,
  saving,
  onToggle,
  className = "",
}: BacklogToggleProps) {
  const { t } = useTranslation();
  const Icon = done ? Check : Circle;
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={t("backlog.toggle", { attribute: attributeName, name: itemName })}
      // Not `disabled`, which would drop the keyboard focus while saving.
      aria-disabled={saving}
      onClick={saving ? undefined : onToggle}
      className={`flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors aria-disabled:cursor-wait focus-visible:outline-2 focus-visible:-outline-offset-4 ${
        done
          ? "border-accent bg-accent text-white hover:bg-accent-strong focus-visible:outline-white"
          : "border-rule text-muted hover:bg-slate-100 hover:text-ink focus-visible:outline-accent"
      } ${className}`}
    >
      <Icon size={16} aria-hidden="true" className="shrink-0" />
      <span className="truncate">
        {t(done ? "backlog.done" : "backlog.pending", { attribute: attributeName })}
      </span>
    </button>
  );
}
