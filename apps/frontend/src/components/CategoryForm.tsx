import { useId, useState } from "react";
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
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const descriptionId = useId();

  return (
    <EntityForm
      {...formProps}
      entityLabel="category"
      initialName={initialValues?.name}
      namePlaceholder="Vinyl records"
      onSubmit={(name) => onSubmit({ name, description: description.trim() || null })}
    >
      <Field id={descriptionId} label="Description" optional>
        <textarea
          id={descriptionId}
          rows={2}
          value={description}
          placeholder="What belongs in this category?"
          onChange={(event) => setDescription(event.target.value)}
          className={`${fieldClass} resize-y`}
        />
      </Field>
    </EntityForm>
  );
}
