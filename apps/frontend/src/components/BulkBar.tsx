import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Category } from "shared";
import { buttonStyles } from "./buttonStyles";
import { errorClass, fieldClass, labelClass } from "./formStyles";

interface BulkBarProps {
  count: number;
  visibleCount: number;
  categories: Category[];
  isWorking: boolean;
  error: string | null;
  onSelectAll: () => void;
  onClear: () => void;
  onMove: (categoryId: number) => void;
  onDelete: () => void;
}

export function BulkBar({
  count,
  visibleCount,
  categories,
  isWorking,
  error,
  onSelectAll,
  onClear,
  onMove,
  onDelete,
}: BulkBarProps) {
  const { t } = useTranslation();
  const [targetId, setTargetId] = useState("");
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const targetFieldId = useId();

  return (
    <div
      role="region"
      aria-label={t("bulk.title")}
      className="mb-4 flex flex-col gap-3 rounded-md border border-rule bg-slate-50 p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p aria-live="polite" className="mr-auto text-sm font-medium text-ink">
          {t("bulk.selected", { count })}
        </p>
        <button type="button" onClick={onSelectAll} className={buttonStyles.ghost}>
          {t("bulk.selectAll", { count: visibleCount })}
        </button>
        <button
          type="button"
          disabled={count === 0}
          onClick={onClear}
          className={buttonStyles.ghost}
        >
          {t("bulk.clear")}
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={targetFieldId} className={labelClass}>
            {t("bulk.moveTo")}
          </label>
          <div className="flex gap-2">
            <select
              id={targetFieldId}
              value={targetId}
              onChange={(event) => setTargetId(event.target.value)}
              className={`${fieldClass} w-auto!`}
            >
              <option value="">{t("bulk.chooseCategory")}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={count === 0 || targetId === "" || isWorking}
              onClick={() => onMove(Number(targetId))}
              className={buttonStyles.secondary}
            >
              {t("bulk.move")}
            </button>
          </div>
        </div>

        {isConfirmingDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-ink">{t("bulk.deleteMessage", { count })}</p>
            <button
              type="button"
              disabled={isWorking}
              onClick={() => {
                setIsConfirmingDelete(false);
                onDelete();
              }}
              className={buttonStyles.danger}
            >
              {t("bulk.confirmDelete", { count })}
            </button>
            <button
              type="button"
              onClick={() => setIsConfirmingDelete(false)}
              className={buttonStyles.secondary}
            >
              {t("common.keepIt")}
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={count === 0 || isWorking}
            onClick={() => setIsConfirmingDelete(true)}
            className={buttonStyles.ghostDanger}
          >
            {t("bulk.delete")}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className={errorClass}>
          {error}
        </p>
      )}
    </div>
  );
}
