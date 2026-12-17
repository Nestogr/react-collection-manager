import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { EntityForm, type EntityFormProps } from "./EntityForm";
import { Field } from "./Field";
import { fieldClass } from "./formStyles";

export interface CategoryFormValues {
  name: string;
  description: string | null;
}

export function CategoryForm({
  initialValues,
  onSubmit,
  ...formProps
}: EntityFormProps<CategoryFormValues>) {
  const { t } = useTranslation();
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const descriptionId = useId();

  return (
    <EntityForm
      {...formProps}
      copyKey="categories"
      initialName={initialValues?.name}
      namePlaceholder={t("categories.namePlaceholder")}
      onSubmit={(name) => onSubmit({ name, description: description.trim() || null })}
    >
      <Field id={descriptionId} label={t("common.description")} optional>
        <textarea
          id={descriptionId}
          rows={2}
          value={description}
          placeholder={t("categories.descriptionPlaceholder")}
          onChange={(event) => setDescription(event.target.value)}
          className={`${fieldClass} resize-y`}
        />
      </Field>
    </EntityForm>
  );
}
