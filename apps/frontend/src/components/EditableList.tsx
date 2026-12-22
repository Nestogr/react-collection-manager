import { Fragment, useId, type ReactNode } from "react";
import { Plus } from "lucide-react";
import {
  useEditableList,
  type EditableListOptions,
  type Entry,
  type FormHandlers,
  type RowState,
} from "../hooks/useEditableList";
import { Collapse } from "./Collapse";
import { EmptyState } from "./EmptyState";
import { LoadingMessage } from "./LoadingMessage";
import { RetryAlert } from "./RetryAlert";
import { buttonStyles } from "./buttonStyles";

export interface EditableListCopy {
  newLabel: string;
  loading: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction: string;
}

export interface EditableListProps<T extends Entry, V> {
  options: EditableListOptions<T, V>;
  copy: EditableListCopy;
  /** `newButton` is false while there is nothing to put it next to. */
  renderHeader: (newButton: ReactNode) => ReactNode;
  renderCreateForm: (handlers: FormHandlers<V>) => ReactNode;
  renderRow: (entry: T, state: RowState<V>) => ReactNode;
  createHeading?: "h2" | "h3";
  listClassName?: string;
}

export function EditableList<T extends Entry, V>({
  options,
  copy,
  renderHeader,
  renderCreateForm,
  renderRow,
  createHeading: CreateHeading = "h2",
  listClassName = "divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-white",
}: EditableListProps<T, V>) {
  const list = useEditableList(options);
  const createHeadingId = useId();
  const { view, isCreating } = list;

  function renderNewButton(label: string) {
    return (
      <button
        ref={list.newButtonRef}
        type="button"
        disabled={list.isBusy}
        onClick={list.openCreate}
        className={buttonStyles.primary}
      >
        <Plus size={18} aria-hidden="true" />
        {label}
      </button>
    );
  }

  return (
    <>
      {renderHeader(view.type === "list" && !isCreating && renderNewButton(copy.newLabel))}

      <p aria-live="polite" className="sr-only">
        {list.announcement}
      </p>

      <Collapse open={isCreating}>
        <div className="pb-6">
          <section
            aria-labelledby={createHeadingId}
            className="rounded-lg border border-rule bg-slate-50 p-5"
          >
            <CreateHeading id={createHeadingId} className="mb-4 text-lg font-semibold text-ink">
              {copy.newLabel}
            </CreateHeading>
            {list.createFormKey > 0 && (
              <Fragment key={list.createFormKey}>{renderCreateForm(list.createForm)}</Fragment>
            )}
          </section>
        </div>
      </Collapse>

      {view.type === "loading" && <LoadingMessage message={copy.loading} />}

      {view.type === "error" && <RetryAlert message={view.message} onRetry={list.retryLoad} />}

      {view.type === "empty" && !isCreating && (
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={renderNewButton(copy.emptyAction)}
        />
      )}

      {view.type === "list" && (
        <ul className={`${listClassName} motion-safe:animate-fade-in`}>
          {list.entries.map((entry) => (
            <Fragment key={entry.id}>{renderRow(entry, list.getRowState(entry))}</Fragment>
          ))}
        </ul>
      )}
    </>
  );
}
