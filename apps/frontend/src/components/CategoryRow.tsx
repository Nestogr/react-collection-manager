import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ListChecks } from "lucide-react";
import type { Category } from "shared";
import type { RowState } from "../hooks/useEditableList";
import { buttonStyles } from "./buttonStyles";
import { CategoryAttributesPanel } from "./CategoryAttributesPanel";
import { CategoryForm, type CategoryFormValues } from "./CategoryForm";
import { Collapse } from "./Collapse";
import { EditableRow } from "./EditableRow";

interface CategoryRowProps {
  category: Category;
  state: RowState<CategoryFormValues>;
}

export function CategoryRow({ category, state }: CategoryRowProps) {
  const [isManagingAttributes, setIsManagingAttributes] = useState(false);
  const [hasOpenedAttributes, setHasOpenedAttributes] = useState(false);
  const attributesButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const panelId = useId();

  function openAttributes() {
    flushSync(() => {
      setHasOpenedAttributes(true);
      setIsManagingAttributes(true);
    });
    panelRef.current?.focus();
  }

  function closeAttributes() {
    flushSync(() => setIsManagingAttributes(false));
    attributesButtonRef.current?.focus();
  }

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
      extraAction={
        <button
          ref={attributesButtonRef}
          type="button"
          onClick={isManagingAttributes ? closeAttributes : openAttributes}
          aria-expanded={isManagingAttributes}
          aria-controls={panelId}
          aria-label={`Attributes of ${category.name}`}
          className={buttonStyles.ghost}
        >
          <ListChecks size={16} aria-hidden="true" />
          Attributes
        </button>
      }
      panel={
        <Collapse open={isManagingAttributes}>
          {hasOpenedAttributes && (
            <CategoryAttributesPanel
              id={panelId}
              categoryId={category.id}
              categoryName={category.name}
              panelRef={panelRef}
              onClose={closeAttributes}
            />
          )}
        </Collapse>
      }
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
