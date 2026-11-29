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
import type { EditableListOptions } from "../hooks/useEditableList";

const OPTIONS: EditableListOptions<Attribute, AttributeFormValues> = {
  load: getAttributes,
  create: (values) => createAttribute(values.name, values.dataType),
  update: (attribute, values) => updateAttribute(attribute.id, values.name, values.dataType),
  remove: deleteAttribute,
  isUnchanged: (attribute, values) =>
    attribute.name === values.name && attribute.dataType === values.dataType,
  loadErrorMessage: "The attributes couldn't be loaded.",
  deleteErrorMessage: "The attribute wasn't deleted. Try again.",
};

const COPY = {
  title: "Attributes",
  description:
    "The details you record about each item, like a release year or its condition. Add them to a category to start using them.",
  newLabel: "New attribute",
  loading: "Loading attributes…",
  emptyTitle: "No attributes yet",
  emptyDescription:
    "Create the details you want to track, like a release year, a condition or the day you got it.",
  emptyAction: "Create your first attribute",
};

export function AttributesPage() {
  return (
    <EditableListPage
      options={OPTIONS}
      copy={COPY}
      renderCreateForm={(handlers) => <AttributeForm {...handlers} submitLabel="Add attribute" />}
      renderRow={(attribute, state) => <AttributeRow attribute={attribute} state={state} />}
    />
  );
}
