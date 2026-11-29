import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { Pencil, Trash2 } from "lucide-react";
import type { Category } from "shared";
import { CategoryForm, type CategoryFormValues } from "./CategoryForm";
import { Collapse } from "./Collapse";
import { buttonStyles } from "./buttonStyles";
import { prefersReducedMotion } from "../utils/motion";

export type CategoryRowMode = "view" | "editing" | "confirmingDelete";

interface CategoryRowProps {
  category: Category;
  mode: CategoryRowMode;
  isRemoving: boolean;
  isDeleting: boolean;
  deleteError: string | null;
  highlightToken: number | null;
  isNameTaken: (name: string) => boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSave: (values: CategoryFormValues) => Promise<void>;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
  onRemoved: () => void;
}

const HIGHLIGHT_KEYFRAMES: Keyframe[] = [
  { backgroundColor: "rgb(43 93 107 / 0.14)" },
  { backgroundColor: "rgb(43 93 107 / 0)" },
];

export function CategoryRow({
  category,
  mode,
  isRemoving,
  isDeleting,
  deleteError,
  highlightToken,
  isNameTaken,
  onEdit,
  onCancelEdit,
  onSave,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
  onRemoved,
}: CategoryRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    if (highlightToken === null || !row) return;

    const reduceMotion = prefersReducedMotion();
    row.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    if (!reduceMotion) {
      row.animate(HIGHLIGHT_KEYFRAMES, { duration: 1600, easing: "ease-out" });
    }
  }, [highlightToken]);

  function handleCancelEdit() {
    flushSync(onCancelEdit);
    editButtonRef.current?.focus();
  }

  async function handleSave(values: CategoryFormValues) {
    await onSave(values);
    editButtonRef.current?.focus({ preventScroll: true });
  }

  function handleRequestDelete() {
    flushSync(onRequestDelete);
    keepButtonRef.current?.focus();
  }

  function handleCancelDelete() {
    flushSync(onCancelDelete);
    deleteButtonRef.current?.focus();
  }

  const isEditing = mode === "editing";
  const isConfirmingDelete = mode === "confirmingDelete";

  return (
    <li>
      <Collapse open={!isRemoving} onClosed={onRemoved}>
        <div ref={rowRef} className={`px-5 py-4 ${isEditing ? "bg-slate-50" : ""}`}>
          {isEditing ? (
            <div className="py-1 motion-safe:animate-fade-in">
              <h2 className="sr-only">Edit {category.name}</h2>
              <CategoryForm
                initialValues={{ name: category.name, description: category.description }}
                submitLabel="Save changes"
                isNameTaken={isNameTaken}
                onSubmit={handleSave}
                onCancel={handleCancelEdit}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="font-medium break-words text-ink">{category.name}</p>
                {category.description ? (
                  <p className="mt-0.5 text-sm break-words whitespace-pre-line text-muted">
                    {category.description}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-slate-400">No description</p>
                )}
              </div>

              {!isConfirmingDelete && (
                <div className="flex shrink-0 gap-1">
                  <button
                    ref={editButtonRef}
                    type="button"
                    onClick={onEdit}
                    className={buttonStyles.ghost}
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil size={16} aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    ref={deleteButtonRef}
                    type="button"
                    onClick={handleRequestDelete}
                    className={buttonStyles.ghostDanger}
                    aria-label={`Delete ${category.name}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}

          <Collapse open={isConfirmingDelete}>
            <div className="pt-4">
              <div
                role="group"
                aria-label={`Confirm deleting ${category.name}`}
                className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4"
              >
                <p className="text-sm text-ink">
                  Delete “{category.name}”? Every item in this category is deleted with it.
                </p>
                {deleteError && (
                  <p role="alert" className="text-sm text-danger">
                    {deleteError}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={onConfirmDelete}
                    className={buttonStyles.danger}
                  >
                    {isDeleting ? "Deleting…" : "Delete category"}
                  </button>
                  <button
                    ref={keepButtonRef}
                    type="button"
                    disabled={isDeleting}
                    onClick={handleCancelDelete}
                    className={buttonStyles.secondary}
                  >
                    Keep it
                  </button>
                </div>
              </div>
            </div>
          </Collapse>
        </div>
      </Collapse>
    </li>
  );
}
