import type { RefObject } from "react";
import type { CategoryAttributeWithAttribute } from "shared";
import { Field } from "./Field";
import { fieldClass, fieldErrorProps } from "./formStyles";

interface AttributeFieldsProps {
  idPrefix: string;
  fields: CategoryAttributeWithAttribute[];
  errors: Record<number, string>;
  inputRefs: RefObject<Map<number, HTMLInputElement>>;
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
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((field) => {
        const inputId = `${idPrefix}-${field.attributeId}`;
        const error = errors[field.attributeId];
        return (
          <Field
            key={field.attributeId}
            id={inputId}
            label={field.attributeName}
            optional={!field.required}
            error={error}
          >
            <input
              ref={(element) => {
                if (element) inputRefs.current.set(field.attributeId, element);
                return () => {
                  inputRefs.current.delete(field.attributeId);
                };
              }}
              id={inputId}
              type={field.attributeDataType}
              step={field.attributeDataType === "number" ? "any" : undefined}
              required={field.required}
              value={valueOf(field.attributeId)}
              onChange={(event) => onChange(field.attributeId, event.target.value)}
              {...fieldErrorProps(inputId, error)}
              className={fieldClass}
            />
          </Field>
        );
      })}
    </div>
  );
}
