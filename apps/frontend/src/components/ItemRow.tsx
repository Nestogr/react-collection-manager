import { Folder } from "lucide-react";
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
  return (
    <EditableRow
      name={item.name}
      state={state}
      deleteMessage={`Delete “${item.name}”? Its saved details are deleted too.`}
      confirmLabel="Delete item"
      renderForm={(handlers) => (
        <ItemForm {...handlers} item={item} categories={categories} submitLabel="Save changes" />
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
        </div>
      </div>
    </EditableRow>
  );
}
