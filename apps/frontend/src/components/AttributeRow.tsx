import { ListTodo, Star } from "lucide-react";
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
          initialValues={{
            name: attribute.name,
            dataType: attribute.dataType,
            options: attribute.options,
            featured: attribute.featured,
            unit: attribute.unit,
            backlog: attribute.backlog,
          }}
          submitLabel={t("common.saveChanges")}
        />
      )}
    >
      <p className="font-medium break-words text-ink">{attribute.name}</p>
      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-1.5">
          <TypeIcon size={14} aria-hidden="true" className="text-accent" />
          {t(dataType.labelKey)}
          {attribute.unit && ` · ${attribute.unit}`}
        </span>
        {attribute.featured && (
          <span className="flex items-center gap-1.5">
            <Star size={14} aria-hidden="true" className="text-accent" />
            {t("attributes.featuredBadge")}
          </span>
        )}
        {attribute.backlog && (
          <span className="flex items-center gap-1.5">
            <ListTodo size={14} aria-hidden="true" className="text-accent" />
            {t("attributes.backlogBadge")}
          </span>
        )}
      </p>
      {attribute.dataType === "list" && (
        <p className="mt-0.5 text-sm break-words text-muted">{attribute.options.join(" · ")}</p>
      )}
    </EditableRow>
  );
}
