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
import type { EditableListOptions } from "../hooks/useEditableList";

const OPTIONS: EditableListOptions<Category, CategoryFormValues> = {
  load: getCategories,
  create: (values) => createCategory(values.name, values.description),
  update: (category, values) => updateCategory(category.id, values.name, values.description),
  remove: deleteCategory,
  isUnchanged: (category, values) =>
    category.name === values.name && category.description === values.description,
  loadErrorMessage: "The categories couldn't be loaded.",
  deleteErrorMessage: "The category wasn't deleted. Try again.",
};

const COPY = {
  title: "Categories",
  description:
    "Group your collection by kind. Each category decides which attributes its items have.",
  newLabel: "New category",
  loading: "Loading categories…",
  emptyTitle: "No categories yet",
  emptyDescription:
    "Start with one for each kind of thing you collect, like vinyl records, comics or plants.",
  emptyAction: "Create your first category",
};

export function CategoriesPage() {
  return (
    <EditableListPage
      options={OPTIONS}
      copy={COPY}
      renderCreateForm={(handlers) => <CategoryForm {...handlers} submitLabel="Add category" />}
      renderRow={(category, state) => <CategoryRow category={category} state={state} />}
    />
  );
}
