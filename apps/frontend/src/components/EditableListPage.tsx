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
import { PageHeader } from "./PageHeader";
import { RetryAlert } from "./RetryAlert";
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

interface ListFilter<T> {
  controls: ReactNode;
  matches?: (entry: T) => boolean;
  emptyMessage: string;
}

interface EditableListPageProps<T extends Entry, V> {
  options: EditableListOptions<T, V>;
  copy: EditableListCopy;
  blocker?: ReactNode;
  filter?: ListFilter<T>;
  renderCreateForm: (handlers: FormHandlers<V, T>) => ReactNode;
  renderRow: (entry: T, state: RowState<V, T>) => ReactNode;
}

export function EditableListPage<T extends Entry, V>({
  options,
  copy,
  blocker,
  filter,
  renderCreateForm,
  renderRow,
}: EditableListPageProps<T, V>) {
  const list = useEditableList(options);
  const createHeadingId = useId();
  const { view, isCreating } = list;
  const matches = filter?.matches;
  const visibleEntries = matches ? list.entries.filter(matches) : list.entries;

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

  if (blocker) {
    return (
      <div className="flex flex-col">
        <PageHeader title={copy.title} description={copy.description} />
        {blocker}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <PageHeader
        title={copy.title}
        description={copy.description}
        action={view.type === "list" && !isCreating && renderNewButton(copy.newLabel)}
      />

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

      {view.type === "error" && <RetryAlert message={view.message} onRetry={list.retryLoad} />}

      {view.type === "empty" && !isCreating && (
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={renderNewButton(copy.emptyAction)}
        />
      )}

      {view.type === "list" && (
        <>
          {filter && <div className="mb-4">{filter.controls}</div>}
          {visibleEntries.length === 0 ? (
            <p className="rounded-lg border border-dashed border-rule p-6 text-muted">
              {filter?.emptyMessage}
            </p>
          ) : (
            <ul className="divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-white motion-safe:animate-fade-in">
              {visibleEntries.map((entry) => (
                <Fragment key={entry.id}>{renderRow(entry, list.getRowState(entry))}</Fragment>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
