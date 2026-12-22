import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import type { CategoryAttributeWithAttribute } from "shared";
import { Field } from "./Field";
import { fieldClass, fieldErrorProps } from "./formStyles";

export type FieldElement = HTMLInputElement | HTMLSelectElement;

interface AttributeFieldsProps {
  idPrefix: string;
  fields: CategoryAttributeWithAttribute[];
  errors: Record<number, string>;
  inputRefs: RefObject<Map<number, FieldElement>>;
  valueOf: (attributeId: number) => string;
  onChange: (attributeId: number, value: string) => void;
}

export function AttributeFields({
  idPrefix,
  fields,
  errors,
  inputRefs,
  valueOf,
  onChange,
}: AttributeFieldsProps) {
  const { t } = useTranslation();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const inputId = `${idPrefix}-${field.attributeId}`;
        const error = errors[field.attributeId];
        const value = valueOf(field.attributeId);
        const register = (element: FieldElement | null) => {
          if (element) inputRefs.current.set(field.attributeId, element);
          return () => {
            inputRefs.current.delete(field.attributeId);
          };
        };
        const isChoice =
          field.attributeDataType === "list" || field.attributeDataType === "boolean";
        const choices =
          field.attributeDataType === "boolean"
            ? [
                { value: "true", label: t("common.yes") },
                { value: "false", label: t("common.no") },
              ]
            : field.attributeOptions.map((option) => ({ value: option, label: option }));
        const isUnknownChoice = value !== "" && !choices.some((choice) => choice.value === value);

        return (
          <Field
            key={field.attributeId}
            id={inputId}
            label={
              field.attributeUnit
                ? `${field.attributeName} (${field.attributeUnit})`
                : field.attributeName
            }
            optional={!field.required}
            error={error}
          >
            {isChoice ? (
              <select
                ref={register}
                id={inputId}
                required={field.required}
                value={value}
                onChange={(event) => onChange(field.attributeId, event.target.value)}
                {...fieldErrorProps(inputId, error)}
                className={fieldClass}
              >
                <option value="">{t("items.chooseValue")}</option>
                {isUnknownChoice && <option value={value}>{value}</option>}
                {choices.map((choice) => (
                  <option key={choice.value} value={choice.value}>
                    {choice.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                ref={register}
                id={inputId}
                type={field.attributeDataType}
                step={field.attributeDataType === "number" ? "any" : undefined}
                inputMode={field.attributeDataType === "url" ? "url" : undefined}
                placeholder={field.attributeDataType === "url" ? "https://" : undefined}
                required={field.required}
                value={value}
                onChange={(event) => onChange(field.attributeId, event.target.value)}
                {...fieldErrorProps(inputId, error)}
                className={fieldClass}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}
