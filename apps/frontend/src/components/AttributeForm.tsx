import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { MAX_ATTRIBUTE_OPTIONS, MAX_ATTRIBUTE_UNIT_LENGTH } from "shared";
import { DATA_TYPES, type DataType } from "../utils/dataTypes";
import { EntityForm, type EntityFormProps } from "./EntityForm";
import { Field } from "./Field";
import { fieldClass, labelClass } from "./formStyles";

export interface AttributeFormValues {
  name: string;
  dataType: DataType;
  options: string[];
  featured: boolean;
  unit: string;
  backlog: boolean;
}

function parseOptions(text: string): string[] {
  const seen = new Set<string>();
  const options: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const option = line.trim();
    if (option === "" || seen.has(option.toLocaleLowerCase())) continue;
    seen.add(option.toLocaleLowerCase());
    options.push(option);
  }
  return options;
}

export function AttributeForm({
  initialValues,
  onSubmit,
  ...formProps
}: EntityFormProps<AttributeFormValues>) {
  const { t } = useTranslation();
  const [dataType, setDataType] = useState<DataType>(initialValues?.dataType ?? "text");
  const [optionsText, setOptionsText] = useState((initialValues?.options ?? []).join("\n"));
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [featured, setFeatured] = useState(initialValues?.featured ?? false);
  const [unit, setUnit] = useState(initialValues?.unit ?? "");
  const [backlog, setBacklog] = useState(initialValues?.backlog ?? false);
  const unitId = useId();
  const typeHintId = useId();
  const typeGroupName = useId();
  const optionsId = useId();

  const isChangingType = initialValues !== undefined && dataType !== initialValues.dataType;

  function validate() {
    if (dataType === "list") {
      const options = parseOptions(optionsText);
      if (options.length === 0) {
        setOptionsError(t("attributes.optionsRequired"));
        return false;
      }
      if (options.length > MAX_ATTRIBUTE_OPTIONS) {
        setOptionsError(t("attributes.tooManyOptions", { max: MAX_ATTRIBUTE_OPTIONS }));
        return false;
      }
    }
    setOptionsError(null);
    return true;
  }

  return (
    <EntityForm
      {...formProps}
      copyKey="attributes"
      initialName={initialValues?.name}
      namePlaceholder={t("attributes.namePlaceholder")}
      validate={validate}
      onSubmit={(name) =>
        onSubmit({
          name,
          dataType,
          options: dataType === "list" ? parseOptions(optionsText) : [],
          featured,
          unit: dataType === "number" ? unit.trim() : "",
          backlog: dataType === "boolean" && backlog,
        })
      }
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

      {dataType === "number" && (
        <Field id={unitId} label={t("attributes.unitLabel")} optional>
          <input
            id={unitId}
            value={unit}
            maxLength={MAX_ATTRIBUTE_UNIT_LENGTH}
            placeholder={t("attributes.unitPlaceholder")}
            onChange={(event) => setUnit(event.target.value)}
            className={fieldClass}
          />
          <p className="text-sm text-muted">{t("attributes.unitHint")}</p>
        </Field>
      )}

      {dataType === "list" && (
        <Field id={optionsId} label={t("attributes.optionsLabel")} error={optionsError}>
          <textarea
            id={optionsId}
            rows={4}
            value={optionsText}
            placeholder={t("attributes.optionsPlaceholder")}
            onChange={(event) => {
              setOptionsText(event.target.value);
              setOptionsError(null);
            }}
            aria-invalid={optionsError ? true : undefined}
            aria-describedby={optionsError ? `${optionsId}-error` : undefined}
            className={`${fieldClass} resize-y`}
          />
          <p className="text-sm text-muted">{t("attributes.optionsHint")}</p>
        </Field>
      )}

      {dataType === "boolean" && (
        <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={backlog}
            onChange={(event) => setBacklog(event.target.checked)}
            className="mt-0.5 size-4 accent-accent"
          />
          <span>
            {t("attributes.backlogLabel")}
            <span className="block text-muted">{t("attributes.backlogHint")}</span>
          </span>
        </label>
      )}

      <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={featured}
          onChange={(event) => setFeatured(event.target.checked)}
          className="mt-0.5 size-4 accent-accent"
        />
        <span>
          {t("attributes.featuredLabel")}
          <span className="block text-muted">{t("attributes.featuredHint")}</span>
        </span>
      </label>
    </EntityForm>
  );
}
