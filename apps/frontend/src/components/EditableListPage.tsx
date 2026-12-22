import { EditableList, type EditableListCopy, type EditableListProps } from "./EditableList";
import type { Entry } from "../hooks/useEditableList";
import { PageHeader } from "./PageHeader";

type EditableListPageProps<T extends Entry, V> = Pick<
  EditableListProps<T, V>,
  "options" | "renderCreateForm" | "renderRow"
> & { copy: EditableListCopy & { title: string; description: string } };

export function EditableListPage<T extends Entry, V>(props: EditableListPageProps<T, V>) {
  const { title, description } = props.copy;
  return (
    <div className="flex flex-col">
      <EditableList
        {...props}
        renderHeader={(newButton) => (
          <PageHeader title={title} description={description} action={newButton} />
        )}
      />
    </div>
  );
}
