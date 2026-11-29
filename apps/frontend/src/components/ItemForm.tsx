import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { Trans, useTranslation } from "react-i18next";
import type { Category, CategoryAttributeWithAttribute, Item } from "shared";
import { useAsync } from "../hooks/useAsync";
import type { FormHandlers } from "../hooks/useEditableList";
import { getCategoryAttributes } from "../services/category-attribute.service";
import { getItemAttributeValueMap } from "../services/item-attribute-value.service";
import type { ItemInput } from "../services/item.service";
import { isUploadedImage } from "../utils/images";
import { sortBy } from "../utils/listState";
import { AttributeFields } from "./AttributeFields";
import { EntityForm } from "./EntityForm";
import { Field } from "./Field";
import { ImageField, type ImageValue } from "./ImageField";
import { RetryAlert } from "./RetryAlert";
import { errorClass, fieldClass, labelClass, linkClass } from "./formStyles";

export interface ItemFormValues {
  input: ItemInput;
  attributesChanged: boolean;
}

interface ItemFormProps extends FormHandlers<ItemFormValues, Item> {
  item?: Item;
  categories: Category[];
  defaultCategoryId?: number;
  submitLabel: string;
}

const ITEM_NAME_MAX_LENGTH = 150;
const NO_SAVED_VALUES = new Map<number, string>();

function initialImage(image: string | null | undefined): ImageValue {
  if (!image) return { kind: "link", url: "" };
  return isUploadedImage(image) ? { kind: "upload", path: image } : { kind: "link", url: image };
}

function imagePath(value: ImageValue): string | null {
  if (value.kind === "upload") return value.path;
  if (value.kind === "link") return value.url.trim() || null;
  return null;
}

export function ItemForm({
  item,
  categories,
  defaultCategoryId,
  isNameTaken,
  onSubmit,
  ...formProps
}: ItemFormProps) {
  const { t } = useTranslation();
  const [categoryId, setCategoryId] = useState(
    item?.categoryId ?? defaultCategoryId ?? categories[0]!.id
  );
  const [description, setDescription] = useState(item?.description ?? "");
  const [image, setImage] = useState<ImageValue>(() => initialImage(item?.image));
  const [edits, setEdits] = useState<Record<number, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});
  const [triedBeforeReady, setTriedBeforeReady] = useState(false);
  const [imageLinkInvalid, setImageLinkInvalid] = useState(false);
  const imageLinkRef = useRef<HTMLInputElement>(null);
  const inputRefs = useRef(new Map<number, HTMLInputElement>());
  const categoryFieldId = useId();
  const descriptionId = useId();
  const fieldIdPrefix = useId();

  const fieldsQuery = useAsync(
    String(categoryId),
    async () => sortBy(await getCategoryAttributes(categoryId), (field) => field.attributeName),
    t("items.fieldsLoadError")
  );
  const savedQuery = useAsync(
    item ? String(item.id) : null,
    () => getItemAttributeValueMap(item?.id ?? 0),
    t("items.valuesLoadError")
  );

  const categoryName = categories.find((entry) => entry.id === categoryId)?.name ?? "";
  const fields = fieldsQuery.state.status === "ready" ? fieldsQuery.state.data : null;
  const savedValues = !item
    ? NO_SAVED_VALUES
    : savedQuery.state.status === "ready"
      ? savedQuery.state.data
      : null;
  const loadError =
    fieldsQuery.state.status === "error"
      ? { message: fieldsQuery.state.message, retry: fieldsQuery.retry }
      : savedQuery.state.status === "error"
        ? { message: savedQuery.state.message, retry: savedQuery.retry }
        : null;
  const isReady = fields !== null && savedValues !== null;
  const categoryChanged = item !== undefined && categoryId !== item.categoryId;

  function valueOf(attributeId: number) {
    return edits[attributeId] ?? savedValues?.get(attributeId) ?? "";
  }

  function isMissing(field: CategoryAttributeWithAttribute) {
    return field.required && valueOf(field.attributeId).trim() === "";
  }

  function requiredMessage(field: CategoryAttributeWithAttribute) {
    return t("items.valueRequired", { name: field.attributeName });
  }

  const missingErrors: Record<number, string> =
    item && !categoryChanged && fields
      ? Object.fromEntries(
          fields.filter(isMissing).map((field) => [field.attributeId, requiredMessage(field)])
        )
      : {};

  function validate() {
    if (imageLinkRef.current?.validity.typeMismatch) {
      setImageLinkInvalid(true);
      imageLinkRef.current.focus();
      return false;
    }
    setImageLinkInvalid(false);

    if (!fields || !isReady) {
      setTriedBeforeReady(true);
      return false;
    }

    const errors: Record<number, string> = {};
    for (const field of fields) {
      if (inputRefs.current.get(field.attributeId)?.validity.badInput) {
        errors[field.attributeId] = t(`items.invalidValue.${field.attributeDataType}`, {
          name: field.attributeName,
        });
      } else if (isMissing(field)) {
        errors[field.attributeId] = requiredMessage(field);
      }
    }
    setFieldErrors(errors);

    const firstInvalid = fields.find((field) => errors[field.attributeId]);
    inputRefs.current.get(firstInvalid?.attributeId ?? -1)?.focus();
    return firstInvalid === undefined;
  }

  function handleSubmit(name: string) {
    const fieldList = fields ?? [];
    const saved = savedValues ?? NO_SAVED_VALUES;
    const fieldValues = fieldList.map((field) => ({
      attributeId: field.attributeId,
      value: valueOf(field.attributeId).trim(),
    }));
    const fieldIds = new Set(fieldList.map((field) => field.attributeId));
    const keptValues = categoryChanged
      ? []
      : [...saved]
          .filter(([attributeId]) => !fieldIds.has(attributeId))
          .map(([attributeId, value]) => ({ attributeId, value }));

    return onSubmit({
      input: {
        name,
        categoryId,
        description: description.trim() || null,
        image: imagePath(image),
        imageFile: image.kind === "file" ? image.file : null,
        attributeValues: [...fieldValues.filter((entry) => entry.value !== ""), ...keptValues],
      },
      attributesChanged: fieldValues.some(
        (entry) => entry.value !== (saved.get(entry.attributeId) ?? "")
      ),
    });
  }

  function changeAttribute(attributeId: number, value: string) {
    setEdits((current) => ({ ...current, [attributeId]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[attributeId];
      return next;
    });
  }

  return (
    <EntityForm
      {...formProps}
      copyKey="items"
      initialName={item?.name}
      namePlaceholder={t("items.namePlaceholder")}
      nameMaxLength={ITEM_NAME_MAX_LENGTH}
      isNameTaken={(name) => isNameTaken(name, (entry) => entry.categoryId === categoryId)}
      describeDuplicate={(name) => t("items.nameTaken", { name, category: categoryName })}
      validate={validate}
      onSubmit={handleSubmit}
    >
      <Field id={categoryFieldId} label={t("items.category")}>
        <select
          id={categoryFieldId}
          value={categoryId}
          onChange={(event) => {
            setCategoryId(Number(event.target.value));
            setFieldErrors({});
          }}
          className={fieldClass}
        >
          {categories.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
        {categoryChanged && savedValues !== null && savedValues.size > 0 && (
          <p className="text-sm text-muted">
            {t("items.categoryChangeHint", { category: categoryName })}
          </p>
        )}
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className={`${labelClass} mb-1.5`}>{t("items.details")}</legend>

        {loadError ? (
          <RetryAlert message={loadError.message} onRetry={loadError.retry} compact />
        ) : fields === null || savedValues === null ? (
          <p className="text-sm text-muted">{t("items.detailsLoading")}</p>
        ) : fields.length === 0 ? (
          <p className="text-sm text-muted">
            <Trans
              i18nKey="items.noDetails"
              values={{ category: categoryName }}
              components={{ a: <Link to="/categories" className={linkClass} /> }}
            />
          </p>
        ) : (
          <AttributeFields
            idPrefix={fieldIdPrefix}
            fields={fields}
            errors={{ ...missingErrors, ...fieldErrors }}
            inputRefs={inputRefs}
            valueOf={valueOf}
            onChange={changeAttribute}
          />
        )}

        {triedBeforeReady && !isReady && (
          <p role="alert" className={errorClass}>
            {loadError ? t("items.detailsFailedBeforeSave") : t("items.detailsStillLoading")}
          </p>
        )}
      </fieldset>

      <Field id={descriptionId} label={t("common.description")} optional>
        <textarea
          id={descriptionId}
          rows={2}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={`${fieldClass} resize-y`}
        />
      </Field>

      <ImageField
        value={image}
        linkError={imageLinkInvalid ? t("items.imageLinkInvalid") : null}
        linkInputRef={imageLinkRef}
        onChange={(next) => {
          setImage(next);
          setImageLinkInvalid(false);
        }}
      />
    </EntityForm>
  );
}
