import { Folder, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Category, Item } from "shared";
import type { RowState } from "../hooks/useEditableList";
import { resolveImageUrl } from "../utils/images";
import { EditableRow } from "./EditableRow";
import { ItemForm, type ItemFormValues } from "./ItemForm";

interface ItemRowProps {
  item: Item;
  categoryName: string | undefined;
  categories: Category[];
  state: RowState<ItemFormValues, Item>;
}

export function ItemRow({ item, categoryName, categories, state }: ItemRowProps) {
  const { t } = useTranslation();
  return (
    <EditableRow
      name={item.name}
      state={state}
      deleteMessage={t("items.deleteMessage", { name: item.name })}
      confirmLabel={t("items.confirmDelete")}
      renderForm={(handlers) => (
        <ItemForm
          {...handlers}
          item={item}
          categories={categories}
          submitLabel={t("common.saveChanges")}
        />
      )}
    >
      <div className="flex gap-4">
        {item.image && (
          <img
            src={resolveImageUrl(item.image)}
            alt=""
            loading="lazy"
            className="size-14 shrink-0 rounded-md border border-rule bg-slate-50 object-cover"
          />
        )}
        <div className="min-w-0">
          <p className="font-medium break-words text-ink">{item.name}</p>
          {categoryName && (
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
              <Folder size={14} aria-hidden="true" className="text-accent" />
              {categoryName}
            </p>
          )}
          {item.description && (
            <p className="mt-1 text-sm break-words whitespace-pre-line text-muted">
              {item.description}
            </p>
          )}
          {item.missingRequired.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-sm text-warning">
              <TriangleAlert size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              {t("items.missingRequired", {
                names: item.missingRequired,
                count: item.missingRequired.length,
              })}
            </p>
          )}
        </div>
      </div>
    </EditableRow>
  );
}
