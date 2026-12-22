import { useId } from "react";
import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { operatorsFor, type Attribute, type AttributeFilter, type FilterOperator } from "shared";
import { buttonStyles } from "./buttonStyles";
import { fieldClass } from "./formStyles";

interface AttributeFiltersProps {
  attributes: Attribute[];
  filters: AttributeFilter[];
  controlsId: string;
  onChange: (filters: AttributeFilter[]) => void;
  maxFilters?: number;
  maxValueLength?: number;
}

function defaultFilter(attribute: Attribute): AttributeFilter {
  return { attributeId: attribute.id, operator: operatorsFor(attribute.dataType)[0]!, value: "" };
}

export function AttributeFilters({
  attributes,
  filters,
  controlsId,
  onChange,
  maxFilters = Infinity,
  maxValueLength,
}: AttributeFiltersProps) {
  const { t } = useTranslation();
  const groupId = useId();

  function update(index: number, next: AttributeFilter) {
    onChange(filters.map((filter, position) => (position === index ? next : filter)));
  }

  function operatorLabel(attribute: Attribute, operator: FilterOperator) {
    return attribute.dataType === "date" && operator !== "eq"
      ? t(`filters.dateOperator.${operator}`)
      : t(`filters.operator.${operator}`);
  }

  if (attributes.length === 0) return null;

  return (
    <div className="mb-4 flex flex-col gap-2">
      {filters.map((filter, index) => {
        const attribute = attributes.find((entry) => entry.id === filter.attributeId);
        if (!attribute) return null;
        const operators = operatorsFor(attribute.dataType);
        const rowId = `${groupId}-${index}`;
        return (
          <div
            key={index}
            role="group"
            aria-label={t("filters.rowLabel", { number: index + 1 })}
            className="flex flex-wrap items-center gap-2"
          >
            <select
              aria-label={t("filters.attribute")}
              aria-controls={controlsId}
              value={attribute.id}
              onChange={(event) => {
                const next = attributes.find((entry) => entry.id === Number(event.target.value));
                if (next) update(index, defaultFilter(next));
              }}
              className={`${fieldClass} w-auto!`}
            >
              {attributes.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.name}
                </option>
              ))}
            </select>
            {operators.length > 1 && (
              <select
                aria-label={t("filters.operatorLabel")}
                aria-controls={controlsId}
                value={filter.operator}
                onChange={(event) =>
                  update(index, { ...filter, operator: event.target.value as FilterOperator })
                }
                className={`${fieldClass} w-auto!`}
              >
                {operators.map((operator) => (
                  <option key={operator} value={operator}>
                    {operatorLabel(attribute, operator)}
                  </option>
                ))}
              </select>
            )}
            {attribute.dataType === "list" || attribute.dataType === "boolean" ? (
              <select
                id={rowId}
                aria-label={t("filters.value")}
                aria-controls={controlsId}
                value={filter.value}
                onChange={(event) => update(index, { ...filter, value: event.target.value })}
                className={`${fieldClass} w-auto!`}
              >
                <option value="">{t("filters.anyValue")}</option>
                {attribute.dataType === "boolean" ? (
                  <>
                    <option value="true">{t("common.yes")}</option>
                    <option value="false">{t("common.no")}</option>
                  </>
                ) : (
                  attribute.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))
                )}
              </select>
            ) : (
              <input
                id={rowId}
                aria-label={t("filters.value")}
                aria-controls={controlsId}
                type={
                  attribute.dataType === "number" || attribute.dataType === "date"
                    ? attribute.dataType
                    : "text"
                }
                step={attribute.dataType === "number" ? "any" : undefined}
                max={attribute.dataType === "date" ? "9999-12-31" : undefined}
                value={filter.value}
                maxLength={maxValueLength}
                onChange={(event) => update(index, { ...filter, value: event.target.value })}
                className={`${fieldClass} w-auto! min-w-40`}
              />
            )}
            <button
              type="button"
              onClick={() => onChange(filters.filter((_, position) => position !== index))}
              aria-label={t("filters.remove", { name: attribute.name })}
              className={buttonStyles.icon}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
      <div>
        <button
          type="button"
          disabled={filters.length >= maxFilters}
          onClick={() => onChange([...filters, defaultFilter(attributes[0]!)])}
          className={buttonStyles.ghost}
        >
          <Plus size={16} aria-hidden="true" />
          {t("filters.add")}
        </button>
      </div>
    </div>
  );
}
