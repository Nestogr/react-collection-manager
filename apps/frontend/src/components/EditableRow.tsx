import { useRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import type { Entry, FormHandlers, RowState } from "../hooks/useEditableList";
import { useHighlight } from "../hooks/useHighlight";
import { Collapse } from "./Collapse";
import { DeleteConfirmation } from "./DeleteConfirmation";
import { RowActions } from "./RowActions";

interface EditableRowProps<V, T extends Entry> {
  name: string;
  state: RowState<V, T>;
  deleteMessage: string;
  confirmLabel: string;
  renderForm: (handlers: FormHandlers<V, T>) => ReactNode;
  extraAction?: ReactNode;
  panel?: ReactNode;
  children: ReactNode;
}

interface RowFormProps<V, T extends Entry> extends FormHandlers<V, T> {
  render: (handlers: FormHandlers<V, T>) => ReactNode;
}

function RowForm<V, T extends Entry>({ render, ...handlers }: RowFormProps<V, T>) {
  return render(handlers);
}

export function EditableRow<V, T extends Entry>({
  name,
  state,
  deleteMessage,
  confirmLabel,
  renderForm,
  extraAction,
  panel,
  children,
}: EditableRowProps<V, T>) {
  const { t } = useTranslation();
  const rowRef = useRef<HTMLDivElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);

  useHighlight(rowRef, state.highlightToken);

  function cancelEdit() {
    flushSync(state.onCancel);
    editButtonRef.current?.focus();
  }

  async function save(values: V) {
    await state.onSave(values);
    editButtonRef.current?.focus({ preventScroll: true });
  }

  function requestDelete() {
    flushSync(state.onRequestDelete);
    keepButtonRef.current?.focus();
  }

  function cancelDelete() {
    flushSync(state.onCancel);
    deleteButtonRef.current?.focus();
  }

  const isEditing = state.mode === "editing";
  const isConfirmingDelete = state.mode === "confirmingDelete";

  return (
    <li>
      <Collapse open={!state.isRemoving} onClosed={state.onRemoved}>
        <div ref={rowRef} className={`px-5 py-4 ${isEditing ? "bg-slate-50" : ""}`}>
          {isEditing ? (
            <div className="py-1 motion-safe:animate-fade-in">
              <h2 className="sr-only">{t("common.editName", { name })}</h2>
              <RowForm
                render={renderForm}
                isSaving={state.isBusy}
                isNameTaken={state.isNameTaken}
                onSubmit={save}
                onCancel={cancelEdit}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">{children}</div>
              {!isConfirmingDelete && (
                <div className="flex shrink-0 flex-wrap gap-1">
                  {extraAction}
                  <RowActions
                    name={name}
                    disabled={state.isBusy}
                    editButtonRef={editButtonRef}
                    deleteButtonRef={deleteButtonRef}
                    onEdit={state.onEdit}
                    onDelete={requestDelete}
                  />
                </div>
              )}
            </div>
          )}

          {!isEditing && panel}

          <DeleteConfirmation
            open={isConfirmingDelete}
            name={name}
            message={deleteMessage}
            confirmLabel={confirmLabel}
            error={state.deleteError}
            isDeleting={state.isBusy}
            cancelButtonRef={keepButtonRef}
            onConfirm={state.onConfirmDelete}
            onCancel={cancelDelete}
          />
        </div>
      </Collapse>
    </li>
  );
}
