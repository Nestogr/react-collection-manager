import { useId, useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { Category, Item } from "shared";
import { getCategories } from "../services/category.service";
import { createItem, deleteItem, getItems, updateItem } from "../services/item.service";
import { EditableListPage } from "../components/EditableListPage";
import { EmptyState } from "../components/EmptyState";
import { ItemForm, type ItemFormValues } from "../components/ItemForm";
import { ItemRow } from "../components/ItemRow";
import { RetryAlert } from "../components/RetryAlert";
import { buttonStyles } from "../components/buttonStyles";
import { controlClass, labelClass } from "../components/formStyles";
import { useAsync } from "../hooks/useAsync";
import type { ListRequests } from "../hooks/useEditableList";

const REQUESTS: ListRequests<Item, ItemFormValues> = {
  load: getItems,
  create: ({ input }) => createItem(input),
  update: (item, { input }) => updateItem(item.id, input),
  remove: deleteItem,
  isUnchanged: (item, { input, attributesChanged }) =>
    item.name === input.name &&
    item.categoryId === input.categoryId &&
    item.description === input.description &&
    item.image === input.image &&
    input.imageFile === null &&
    !attributesChanged,
};

const NO_CATEGORIES: Category[] = [];

export function ItemsPage() {
  const { t } = useTranslation();
  const { state, retry } = useAsync("categories", getCategories, t("items.categoriesLoadError"));
  const [filterCategoryId, setFilterCategoryId] = useState<number | null>(null);
  const filterId = useId();

  const categories = state.status === "ready" ? state.data : NO_CATEGORIES;
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const filterName = filterCategoryId === null ? undefined : categoryNames.get(filterCategoryId);

  let blocker = null;
  if (state.status === "loading") {
    blocker = (
      <p aria-live="polite" className="text-muted">
        {t("items.loading")}
      </p>
    );
  } else if (state.status === "error") {
    blocker = <RetryAlert message={state.message} onRetry={retry} />;
  } else if (categories.length === 0) {
    blocker = (
      <EmptyState
        title={t("items.noCategoriesTitle")}
        description={t("items.noCategoriesDescription")}
        action={
          <Link to="/categories" className={buttonStyles.primary}>
            {t("items.goToCategories")}
          </Link>
        }
      />
    );
  }

  return (
    <EditableListPage
      options={{
        ...REQUESTS,
        loadErrorMessage: t("items.loadError"),
        deleteErrorMessage: t("items.deleteError"),
      }}
      copy={{
        title: t("items.title"),
        description: t("items.description"),
        newLabel: t("items.new"),
        loading: t("items.loading"),
        emptyTitle: t("items.emptyTitle"),
        emptyDescription: t("items.emptyDescription"),
        emptyAction: t("items.emptyAction"),
      }}
      blocker={blocker}
      filter={{
        matches:
          filterCategoryId === null ? undefined : (item) => item.categoryId === filterCategoryId,
        emptyMessage: t("items.filterEmpty", { category: filterName }),
        controls: (
          <div className="flex items-center gap-2">
            <label htmlFor={filterId} className={labelClass}>
              {t("items.filterLabel")}
            </label>
            <select
              id={filterId}
              value={filterCategoryId ?? ""}
              onChange={(event) =>
                setFilterCategoryId(event.target.value === "" ? null : Number(event.target.value))
              }
              className={controlClass}
            >
              <option value="">{t("items.allCategories")}</option>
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
          submitLabel={t("items.add")}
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
