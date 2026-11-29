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
import { buttonStyles } from "./buttonStyles";

interface EditableListCopy {
  title: string;
  description: string;
  newLabel: string;
  loading: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction: string;
}

interface EditableListPageProps<T extends Entry, V> {
  options: EditableListOptions<T, V>;
  copy: EditableListCopy;
  renderCreateForm: (handlers: FormHandlers<V>) => ReactNode;
  renderRow: (entry: T, state: RowState<V>) => ReactNode;
}

export function EditableListPage<T extends Entry, V>({
  options,
  copy,
  renderCreateForm,
  renderRow,
}: EditableListPageProps<T, V>) {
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
    <div className="flex flex-col">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-prose">
          <h1 className="text-3xl font-semibold tracking-tight text-ink">{copy.title}</h1>
          <p className="mt-2 text-muted">{copy.description}</p>
        </div>
        {view.type === "list" && !isCreating && renderNewButton(copy.newLabel)}
      </header>

      <p aria-live="polite" className="sr-only">
        {list.announcement}
      </p>

      <Collapse open={isCreating}>
        <div className="pb-6">
          <section
            aria-labelledby={createHeadingId}
            className="rounded-lg border border-rule bg-slate-50 p-5"
          >
            <h2 id={createHeadingId} className="mb-4 text-lg font-semibold text-ink">
              {copy.newLabel}
            </h2>
            <Fragment key={list.createFormKey}>{renderCreateForm(list.createForm)}</Fragment>
          </section>
        </div>
      </Collapse>

      {view.type === "loading" && (
        <p aria-live="polite" className="text-muted">
          {copy.loading}
        </p>
      )}

      {view.type === "error" && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-lg border border-rule p-5"
        >
          <p className="text-ink">{view.message}</p>
          <button type="button" onClick={list.retryLoad} className={buttonStyles.secondary}>
            Try again
          </button>
        </div>
      )}

      {view.type === "empty" && !isCreating && (
        <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-rule p-8 motion-safe:animate-fade-in">
          <div>
            <h2 className="text-lg font-semibold text-ink">{copy.emptyTitle}</h2>
            <p className="mt-1 max-w-prose text-muted">{copy.emptyDescription}</p>
          </div>
          {renderNewButton(copy.emptyAction)}
        </div>
      )}

      {view.type === "list" && (
        <ul className="divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-white motion-safe:animate-fade-in">
          {list.entries.map((entry) => (
            <Fragment key={entry.id}>{renderRow(entry, list.getRowState(entry))}</Fragment>
          ))}
        </ul>
      )}
    </div>
  );
}
