import { LayoutGrid, Table } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "./buttonStyles";

interface ViewToggleProps {
  isTable: boolean;
  onChange: (isTable: boolean) => void;
}

export function ViewToggle({ isTable, onChange }: ViewToggleProps) {
  const { t } = useTranslation();
  const options = [
    { table: false, label: t("collection.viewGrid"), icon: LayoutGrid },
    { table: true, label: t("collection.viewTable"), icon: Table },
  ];
  return (
    <div role="group" aria-label={t("collection.view")} className="flex gap-1">
      {options.map(({ table, label, icon: Icon }) => (
        <button
          key={label}
          type="button"
          aria-pressed={table === isTable}
          onClick={() => onChange(table)}
          aria-label={label}
          className={`${buttonStyles.icon} ${table === isTable ? "bg-slate-100 text-ink" : ""}`}
        >
          <Icon size={18} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
