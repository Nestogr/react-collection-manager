import type { Attribute } from "shared";
import type { RowState } from "../hooks/useEditableList";
import { getDataType } from "../utils/dataTypes";
import { AttributeForm, type AttributeFormValues } from "./AttributeForm";
import { EditableRow } from "./EditableRow";

interface AttributeRowProps {
  attribute: Attribute;
  state: RowState<AttributeFormValues>;
}

export function AttributeRow({ attribute, state }: AttributeRowProps) {
  const dataType = getDataType(attribute.dataType);
  const TypeIcon = dataType.icon;

  return (
    <EditableRow
      name={attribute.name}
      state={state}
      deleteMessage={`Delete “${attribute.name}”? It's removed from every category, and the values saved on items are lost.`}
      confirmLabel="Delete attribute"
      renderForm={(handlers) => (
        <AttributeForm
          {...handlers}
          initialValues={{ name: attribute.name, dataType: attribute.dataType }}
          submitLabel="Save changes"
        />
      )}
    >
      <p className="font-medium break-words text-ink">{attribute.name}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
        <TypeIcon size={14} aria-hidden="true" className="text-accent" />
        {dataType.label}
      </p>
    </EditableRow>
  );
}
