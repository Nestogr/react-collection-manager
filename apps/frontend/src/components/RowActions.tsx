import type { Ref } from "react";
import { Pencil, Trash2 } from "lucide-react";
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
  return (
    <div className="flex shrink-0 gap-1">
      <button
        ref={editButtonRef}
        type="button"
        disabled={disabled}
        onClick={onEdit}
        className={buttonStyles.ghost}
        aria-label={`Edit ${name}`}
      >
        <Pencil size={16} aria-hidden="true" />
        Edit
      </button>
      <button
        ref={deleteButtonRef}
        type="button"
        disabled={disabled}
        onClick={onDelete}
        className={buttonStyles.ghostDanger}
        aria-label={`Delete ${name}`}
      >
        <Trash2 size={16} aria-hidden="true" />
        Delete
      </button>
    </div>
  );
}
