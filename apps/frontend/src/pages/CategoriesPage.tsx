import { useTranslation } from "react-i18next";
import { useAsync } from "../hooks/useAsync";
import { getItems } from "../services/item.service";
import type { Category } from "shared";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../services/category.service";
import { CategoryForm, type CategoryFormValues } from "../components/CategoryForm";
import { CategoryRow } from "../components/CategoryRow";
import { EditableListPage } from "../components/EditableListPage";
import type { ListRequests } from "../hooks/useEditableList";

const REQUESTS: ListRequests<Category, CategoryFormValues> = {
  load: getCategories,
  create: (values) => createCategory(values.name, values.description),
  update: (category, values) => updateCategory(category.id, values.name, values.description),
  remove: deleteCategory,
  isUnchanged: (category, values) =>
    category.name === values.name && category.description === values.description,
};

export function CategoriesPage() {
  const { t } = useTranslation();
  const counts = useAsync(
    "category-counts",
    async () => {
      const items = await getItems();
      const byCategory = new Map<number, number>();
      for (const item of items) {
        byCategory.set(item.categoryId, (byCategory.get(item.categoryId) ?? 0) + 1);
      }
      return byCategory;
    },
    t("categories.loadError")
  );
  const itemCounts = counts.state.status === "ready" ? counts.state.data : null;
  return (
    <EditableListPage
      options={{
        ...REQUESTS,
        loadErrorMessage: t("categories.loadError"),
        deleteErrorMessage: t("categories.deleteError"),
      }}
      copy={{
        title: t("categories.title"),
        description: t("categories.description"),
        newLabel: t("categories.new"),
        loading: t("categories.loading"),
        emptyTitle: t("categories.emptyTitle"),
        emptyDescription: t("categories.emptyDescription"),
        emptyAction: t("categories.emptyAction"),
      }}
      renderCreateForm={(handlers) => (
        <CategoryForm {...handlers} submitLabel={t("categories.add")} />
      )}
      renderRow={(category, state) => (
        <CategoryRow
          category={category}
          state={state}
          itemCount={itemCounts ? (itemCounts.get(category.id) ?? 0) : null}
        />
      )}
    />
  );
}
