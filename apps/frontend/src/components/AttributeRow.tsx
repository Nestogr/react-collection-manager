import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();
  const dataType = getDataType(attribute.dataType);
  const TypeIcon = dataType.icon;

  return (
    <EditableRow
      name={attribute.name}
      state={state}
      deleteMessage={t("attributes.deleteMessage", { name: attribute.name })}
      confirmLabel={t("attributes.confirmDelete")}
      renderForm={(handlers) => (
        <AttributeForm
          {...handlers}
          initialValues={{ name: attribute.name, dataType: attribute.dataType }}
          submitLabel={t("common.saveChanges")}
        />
      )}
    >
      <p className="font-medium break-words text-ink">{attribute.name}</p>
      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
        <TypeIcon size={14} aria-hidden="true" className="text-accent" />
        {t(dataType.labelKey)}
      </p>
    </EditableRow>
  );
}
