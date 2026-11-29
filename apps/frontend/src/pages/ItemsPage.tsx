import { useId, useState } from "react";
import { Link } from "react-router";
import type { Category, Item } from "shared";
import { getCategories } from "../services/category.service";
import { createItem, deleteItem, getItems, updateItem } from "../services/item.service";
import {
  assignItemAttributeValues,
  syncItemAttributeValues,
} from "../services/item-attribute-value.service";
import { EditableListPage } from "../components/EditableListPage";
import { EmptyState } from "../components/EmptyState";
import { ItemForm, type ItemFormValues } from "../components/ItemForm";
import { ItemRow } from "../components/ItemRow";
import { RetryAlert } from "../components/RetryAlert";
import { buttonStyles } from "../components/buttonStyles";
import { fieldClass, labelClass } from "../components/formStyles";
import { useAsync } from "../hooks/useAsync";
import type { EditableListOptions } from "../hooks/useEditableList";

const OPTIONS: EditableListOptions<Item, ItemFormValues> = {
  load: getItems,
  create: async (values) => {
    const item = await createItem(values.name, values.categoryId, values.description, values.image);
    try {
      await assignItemAttributeValues(item.id, values.attributeValues);
    } catch (error) {
      await deleteItem(item.id).catch(() => undefined);
      throw error;
    }
    return item;
  },
  update: async (item, values) => {
    await syncItemAttributeValues(
      item.id,
      values.attributeValues,
      item.categoryId !== values.categoryId
    );
    return updateItem(item.id, values.name, values.categoryId, values.description, values.image);
  },
  remove: deleteItem,
  isUnchanged: (item, values) =>
    item.name === values.name &&
    item.categoryId === values.categoryId &&
    item.description === values.description &&
    item.image === values.image &&
    !values.attributesChanged,
  loadErrorMessage: "The items couldn't be loaded.",
  deleteErrorMessage: "The item wasn't deleted. Try again.",
};

const NO_CATEGORIES: Category[] = [];

export function ItemsPage() {
  const { state, retry } = useAsync(
    "categories",
    getCategories,
    "The categories couldn't be loaded."
  );
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const filterId = useId();

  const categories = state.status === "ready" ? state.data : NO_CATEGORIES;
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const filterName = filterCategoryId === null ? undefined : categoryNames.get(filterCategoryId);

  let blocker = null;
  if (state.status === "loading") {
    blocker = (
      <p aria-live="polite" className="text-muted">
        Loading items…
      </p>
    );
  } else if (state.status === "error") {
    blocker = <RetryAlert message={state.message} onRetry={retry} />;
  } else if (categories.length === 0) {
    blocker = (
      <EmptyState
        title="Create a category first"
        description="Every item belongs to a category, like vinyl records or comics. Once you have one, you can start adding items."
        action={
          <Link to="/categories" className={buttonStyles.primary}>
            Go to categories
          </Link>
        }
      />
    );
  }

  return (
    <EditableListPage
      options={OPTIONS}
      copy={{
        title: "Items",
        description: "Everything in your collection, with the details its category records.",
        newLabel: "New item",
        loading: "Loading items…",
        emptyTitle: "No items yet",
        emptyDescription: "Add the first thing in your collection.",
        emptyAction: "Add your first item",
      }}
      blocker={blocker}
      filter={{
        matches:
          filterCategoryId === null ? undefined : (item) => item.categoryId === filterCategoryId,
        emptyMessage: `There are no items in ${filterName} yet.`,
        controls: (
          <div className="flex items-center gap-2">
            <label htmlFor={filterId} className={labelClass}>
              Show
            </label>
            <select
              id={filterId}
              value={filterCategoryId ?? ""}
              onChange={(event) =>
                setFilterCategoryId(event.target.value === "" ? null : Number(event.target.value))
              }
              className={`${fieldClass} w-auto`}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        ),
      }}
      renderCreateForm={(handlers) => (
        <ItemForm
          {...handlers}
          categories={categories}
          defaultCategoryId={filterCategoryId ?? undefined}
          submitLabel="Add item"
        />
      )}
      renderRow={(item, rowState) => (
        <ItemRow
          item={item}
          categoryName={categoryNames.get(item.categoryId)}
          categories={categories}
          state={rowState}
        />
      )}
    />
  );
}
