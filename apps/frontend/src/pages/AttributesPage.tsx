import { useTranslation } from "react-i18next";
import type { Attribute } from "shared";
import {
  createAttribute,
  deleteAttribute,
  getAttributes,
  updateAttribute,
} from "../services/attribute.service";
import { AttributeForm, type AttributeFormValues } from "../components/AttributeForm";
import { AttributeRow } from "../components/AttributeRow";
import { EditableListPage } from "../components/EditableListPage";
import type { ListRequests } from "../hooks/useEditableList";

const REQUESTS: ListRequests<Attribute, AttributeFormValues> = {
  load: getAttributes,
  create: (values) => createAttribute(values),
  update: (attribute, values) => updateAttribute(attribute.id, values),
  remove: deleteAttribute,
  isUnchanged: (attribute, values) =>
    attribute.name === values.name &&
    attribute.dataType === values.dataType &&
    attribute.featured === values.featured &&
    attribute.unit === values.unit &&
    attribute.backlog === values.backlog &&
    attribute.options.join("\n") === values.options.join("\n"),
};

export function AttributesPage() {
  const { t } = useTranslation();
  return (
    <EditableListPage
      options={{
        ...REQUESTS,
        loadErrorMessage: t("attributes.loadError"),
        deleteErrorMessage: t("attributes.deleteError"),
      }}
      copy={{
        title: t("attributes.title"),
        description: t("attributes.description"),
        newLabel: t("attributes.new"),
        loading: t("attributes.loading"),
        emptyTitle: t("attributes.emptyTitle"),
        emptyDescription: t("attributes.emptyDescription"),
        emptyAction: t("attributes.emptyAction"),
      }}
      renderCreateForm={(handlers) => (
        <AttributeForm {...handlers} submitLabel={t("attributes.add")} />
      )}
      renderRow={(attribute, state) => <AttributeRow attribute={attribute} state={state} />}
    />
  );
}
