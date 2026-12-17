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
        <ul className="divide-y divide-rule overflow-hidden rounded-lg border border-rule bg-white motion-safe:animate-fade-in">
          {list.entries.map((entry) => (
            <Fragment key={entry.id}>{renderRow(entry, list.getRowState(entry))}</Fragment>
          ))}
        </ul>
      )}
    </div>
  );
}
