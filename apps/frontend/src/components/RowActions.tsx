import type { Ref } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { buttonStyles } from "./buttonStyles";

interface RowActionsProps {
  name: string;
  disabled: boolean;
  editButtonRef: Ref<HTMLButtonElement>;
  deleteButtonRef: Ref<HTMLButtonElement>;
  onEdit: () => void;
  onDelete: () => void;
}

export function RowActions({
  name,
  disabled,
  editButtonRef,
  deleteButtonRef,
  onEdit,
  onDelete,
}: RowActionsProps) {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 gap-1">
      <button
        ref={editButtonRef}
        type="button"
        disabled={disabled}
        onClick={onEdit}
        className={buttonStyles.ghost}
        aria-label={t("common.editName", { name })}
      >
        <Pencil size={16} aria-hidden="true" />
        {t("common.edit")}
      </button>
      <button
        ref={deleteButtonRef}
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className={buttonStyles.ghostDanger}
        aria-label={t("common.deleteName", { name })}
      >
        <Trash2 size={16} aria-hidden="true" />
        {t("common.delete")}
      </button>
    </div>
  );
}
