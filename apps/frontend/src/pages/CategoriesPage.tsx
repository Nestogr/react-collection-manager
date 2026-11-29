import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Plus } from "lucide-react";
import type { Category } from "shared";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../services/category.service";
import { getApiErrorMessage } from "../services/apiClient";
import { CategoryForm, type CategoryFormValues } from "../components/CategoryForm";
import { CategoryRow, type CategoryRowMode } from "../components/CategoryRow";
import { Collapse } from "../components/Collapse";
import { buttonStyles } from "../components/buttonStyles";
import { prefersReducedMotion } from "../utils/motion";

type LoadState = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

type Mode =
  | { type: "idle" }
  | { type: "creating" }
  | { type: "editing"; id: number }
  | { type: "confirmingDelete"; id: number };

const IDLE: Mode = { type: "idle" };

function sortByName(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => a.name.localeCompare(b.name));
}

function getRowMode(mode: Mode, id: number): CategoryRowMode {
  if (mode.type === "editing" && mode.id === id) return "editing";
  if (mode.type === "confirmingDelete" && mode.id === id) return "confirmingDelete";
  return "view";
}

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const [mode, setMode] = useState<Mode>(IDLE);
  const [createFormKey, setCreateFormKey] = useState(0);
  const [removingIds, setRemovingIds] = useState<number[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<{ id: number; token: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const newCategoryButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let ignore = false;
    getCategories().then(
      (data) => {
        if (ignore) return;
        setCategories(data);
        setLoadState({ status: "ready" });
      },
      (error: unknown) => {
        if (ignore) return;
        setLoadState({
          status: "error",
          message: getApiErrorMessage(error, "The categories couldn't be loaded."),
        });
      }
    );
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoadState({ status: "loading" });
    setReloadKey((key) => key + 1);
  }

  function changeMode(next: Mode) {
    setMode(next);
    setDeleteError(null);
  }

  function highlightRow(id: number) {
    setHighlight((current) => ({ id, token: (current?.token ?? 0) + 1 }));
  }

  function isNameTaken(name: string, exceptId?: number) {
    const normalized = name.toLowerCase();
    return categories.some(
      (category) => category.id !== exceptId && category.name.toLowerCase() === normalized
    );
  }

  function openCreate() {
    setCreateFormKey((key) => key + 1);
    changeMode({ type: "creating" });
  }

  function cancelCreate() {
    flushSync(() => changeMode(IDLE));
    newCategoryButtonRef.current?.focus();
  }

  async function handleCreate(values: CategoryFormValues) {
    const created = await createCategory(values.name, values.description);
    flushSync(() => {
      setCategories((current) => sortByName([...current, created]));
      changeMode(IDLE);
      highlightRow(created.id);
      setAnnouncement(`Added ${created.name}.`);
    });
    newCategoryButtonRef.current?.focus({ preventScroll: true });
  }

  async function handleUpdate(category: Category, values: CategoryFormValues) {
    const unchanged = values.name === category.name && values.description === category.description;
    if (unchanged) {
      flushSync(() => changeMode(IDLE));
      return;
    }

    const updated = await updateCategory(category.id, values.name, values.description);
    flushSync(() => {
      setCategories((current) =>
        sortByName(current.map((item) => (item.id === category.id ? updated : item)))
      );
      changeMode(IDLE);
      highlightRow(category.id);
      setAnnouncement(`Saved ${updated.name}.`);
    });
  }

  function removeCategory(id: number) {
    setCategories((current) => current.filter((item) => item.id !== id));
    setRemovingIds((ids) => ids.filter((removingId) => removingId !== id));
  }

  async function handleDelete(category: Category) {
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteCategory(category.id);
    } catch (error) {
      setDeleteError(getApiErrorMessage(error, "The category wasn't deleted. Try again."));
      return;
    } finally {
      setIsDeleting(false);
    }

    flushSync(() => {
      changeMode(IDLE);
      setAnnouncement(`Deleted ${category.name}.`);
      if (prefersReducedMotion()) {
        removeCategory(category.id);
      } else {
        setRemovingIds((ids) => [...ids, category.id]);
      }
    });
    newCategoryButtonRef.current?.focus();
  }

  function handleRemoved(id: number) {
    const wasLast = categories.length === 1;
    flushSync(() => removeCategory(id));
    if (wasLast) newCategoryButtonRef.current?.focus();
  }

  const isCreating = mode.type === "creating";
  const isEmpty = loadState.status === "ready" && categories.length === 0;

  return (
    <div className="flex flex-col">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-prose">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">Categories</h1>
          <p className="mt-2 text-muted">
            Group your collection by kind. Each category decides which attributes its items have.
          </p>
        </div>
        {loadState.status === "ready" && !isEmpty && !isCreating && (
          <button
            ref={newCategoryButtonRef}
            type="button"
            onClick={openCreate}
            className={buttonStyles.primary}
          >
            <Plus size={18} aria-hidden="true" />
            New category
          </button>
        )}
      </header>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <Collapse open={isCreating}>
        <div className="pb-6">
          <section
            aria-labelledby="new-category-heading"
            className="rounded-lg border border-rule bg-slate-50 p-5"
          >
            <h2 id="new-category-heading" className="mb-4 text-lg font-semibold text-ink">
              New category
            </h2>
            <CategoryForm
              key={createFormKey}
              submitLabel="Add category"
              isNameTaken={isNameTaken}
              onSubmit={handleCreate}
              onCancel={cancelCreate}
            />
          </section>
        </div>
      </Collapse>

      {loadState.status === "loading" && (
        <p aria-live="polite" className="text-muted">
          Loading categories…
        </p>
      )}

      {loadState.status === "error" && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg border border-rule p-5"
        >
          <p className="text-ink">{loadState.message}</p>
          <button type="button" onClick={retryLoad} className={buttonStyles.secondary}>
            Try again
          </button>
        </div>
      )}

      {isEmpty && !isCreating && (
        <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-rule p-8 motion-safe:animate-fade-in">
          <div>
            <h2 className="text-lg font-semibold text-ink">No categories yet</h2>
            <p className="mt-1 max-w-prose text-muted">
              Start with one for each kind of thing you collect, like vinyl records, comics or
              plants.
            </p>
          </div>
          <button
            ref={newCategoryButtonRef}
            type="button"
            onClick={openCreate}
            className={buttonStyles.primary}
          >
            <Plus size={18} aria-hidden="true" />
            Create your first category
          </button>
        </div>
      )}

      {categories.length > 0 && (
        <ul className="divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-white motion-safe:animate-fade-in">
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              mode={getRowMode(mode, category.id)}
              isRemoving={removingIds.includes(category.id)}
              isDeleting={isDeleting}
              deleteError={
                mode.type === "confirmingDelete" && mode.id === category.id ? deleteError : null
              }
              highlightToken={highlight?.id === category.id ? highlight.token : null}
              isNameTaken={(name) => isNameTaken(name, category.id)}
              onEdit={() => changeMode({ type: "editing", id: category.id })}
              onCancelEdit={() => changeMode(IDLE)}
              onSave={(values) => handleUpdate(category, values)}
              onRequestDelete={() => changeMode({ type: "confirmingDelete", id: category.id })}
              onCancelDelete={() => changeMode(IDLE)}
              onConfirmDelete={() => handleDelete(category)}
              onRemoved={() => handleRemoved(category.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
