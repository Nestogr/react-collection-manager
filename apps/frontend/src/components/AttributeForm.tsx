import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { DATA_TYPES, type DataType } from "../utils/dataTypes";
import { EntityForm, type EntityFormProps } from "./EntityForm";
import { labelClass } from "./formStyles";

export interface AttributeFormValues {
  name: string;
  dataType: DataType;
}

export function AttributeForm({
  initialValues,
  onSubmit,
  ...formProps
}: EntityFormProps<AttributeFormValues>) {
  const { t } = useTranslation();
  const [dataType, setDataType] = useState<DataType>(initialValues?.dataType ?? "text");
  const typeHintId = useId();
  const typeGroupName = useId();

  const isChangingType = initialValues !== undefined && dataType !== initialValues.dataType;

  return (
    <EntityForm
      {...formProps}
      copyKey="attributes"
      initialName={initialValues?.name}
      namePlaceholder={t("attributes.namePlaceholder")}
      onSubmit={(name) => onSubmit({ name, dataType })}
    >
      <fieldset aria-describedby={isChangingType ? typeHintId : undefined}>
        <legend className={`${labelClass} mb-1.5`}>{t("attributes.typeLabel")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {DATA_TYPES.map((option) => {
            const Icon = option.icon;
            const isSelected = option.value === dataType;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer gap-3 rounded-md border bg-white p-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                  isSelected
                    ? "border-accent ring-1 ring-accent"
                    : "border-rule hover:border-slate-400"
                }`}
              >
                <input
                  type="radio"
                  name={typeGroupName}
                  value={option.value}
                  checked={isSelected}
                  onChange={() => setDataType(option.value)}
                  className="sr-only"
                />
                <Icon
                  size={18}
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 ${isSelected ? "text-accent" : "text-muted"}`}
                />
                <span className="flex flex-col">
                  <span className="text-sm font-medium text-ink">{t(option.labelKey)}</span>
                  <span className="text-sm text-muted">{t(option.exampleKey)}</span>
                </span>
              </label>
            );
          })}
        </div>
        {isChangingType && (
          <p id={typeHintId} className="mt-2 text-sm text-muted">
            {t("attributes.typeChangeHint")}
          </p>
        )}
      </fieldset>
    </EntityForm>
  );
}
