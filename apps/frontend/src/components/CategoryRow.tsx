import type { Category } from "shared";
import type { RowState } from "../hooks/useEditableList";
import { CategoryForm, type CategoryFormValues } from "./CategoryForm";
import { EditableRow } from "./EditableRow";

interface CategoryRowProps {
  category: Category;
  state: RowState<CategoryFormValues>;
}

export function CategoryRow({ category, state }: CategoryRowProps) {
  return (
    <EditableRow
      name={category.name}
      state={state}
      deleteMessage={`Delete “${category.name}”? Every item in this category is deleted with it.`}
      confirmLabel="Delete category"
      renderForm={(handlers) => (
        <CategoryForm
          {...handlers}
          initialValues={{ name: category.name, description: category.description }}
          submitLabel="Save changes"
        />
      )}
    >
      <p className="font-medium break-words text-ink">{category.name}</p>
      {category.description ? (
        <p className="mt-0.5 text-sm break-words whitespace-pre-line text-muted">
          {category.description}
        </p>
      ) : (
        <p className="mt-0.5 text-sm text-slate-400">No description</p>
      )}
    </EditableRow>
  );
}
