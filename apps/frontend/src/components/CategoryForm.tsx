import { useId, useState } from "react";
import { EntityForm, type EntityFormProps } from "./EntityForm";
import { fieldClass, labelClass } from "./formStyles";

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
      <div className="flex flex-col gap-1.5">
        <label htmlFor={descriptionId} className={labelClass}>
          Description <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={descriptionId}
          rows={2}
          value={description}
          placeholder="What belongs in this category?"
          onChange={(event) => setDescription(event.target.value)}
          className={`${fieldClass} resize-y`}
        />
      </div>
    </EntityForm>
  );
}
