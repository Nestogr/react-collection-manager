import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  MAX_REPORT_FILTER_VALUE_LENGTH,
  MAX_REPORT_FILTERS,
  REPORT_MEASURES,
  type ReportInput,
  type ReportMeasure,
} from "shared";
import type { Snapshot } from "../services/collection.service";
import {
  isFilterValid,
  isReportBroken,
  measurableAttributes,
  usableAttributes,
} from "../utils/reports";
import { AttributeFilters } from "./AttributeFilters";
import { EntityForm, type EntityFormProps } from "./EntityForm";
import { Field } from "./Field";
import { errorClass, fieldClass, fieldErrorProps, labelClass } from "./formStyles";
import { ReportValue } from "./ReportValue";

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

function Checkbox({ label, checked, onChange, className = "" }: CheckboxProps) {
  return (
    <label className={`flex cursor-pointer items-center gap-2 text-sm text-ink ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-accent"
      />
      {label}
    </label>
  );
}

type ReportFormProps = EntityFormProps<ReportInput> & { data: Snapshot };

export function ReportForm({ data, initialValues, onSubmit, ...formProps }: ReportFormProps) {
  const { t } = useTranslation();
  const { categories, attributes } = data;
  const [measure, setMeasure] = useState<ReportMeasure>(initialValues?.measure ?? "count");
  const [attributeId, setAttributeId] = useState(initialValues?.attributeId ?? null);
  const [categoryId, setCategoryId] = useState(
    () => categories.find(({ id }) => id === initialValues?.categoryId)?.id ?? null
  );
  const [favoritesOnly, setFavoritesOnly] = useState(initialValues?.favoritesOnly ?? false);
  const [showOnHome, setShowOnHome] = useState(initialValues?.showOnHome ?? false);
  const [filters, setFilters] = useState(() =>
    (initialValues?.filters ?? []).filter((filter) =>
      // Against the category the form starts with, which isn't the stored one if that was deleted.
      isFilterValid(filter, usableAttributes(attributes, categoryId))
    )
  );
  const [isSubmitted, setIsSubmitted] = useState(false);
  const attributeRef = useRef<HTMLSelectElement>(null);
  const measureId = useId();
  const attributeSelectId = useId();
  const categorySelectId = useId();
  const previewId = useId();

  const usable = usableAttributes(attributes, categoryId);
  const candidates = measurableAttributes(measure, usable);
  const selected = candidates.find(({ id }) => id === attributeId) ?? candidates[0];
  const definition = {
    measure,
    attributeId: selected?.id ?? null,
    categoryId,
    favoritesOnly,
    // Trimmed as the server stores them, so the preview counts what the saved statistic will.
    filters: filters
      .map((filter) => ({ ...filter, value: filter.value.trim() }))
      .filter(
        (filter) => filter.value !== "" && usable.some(({ id }) => id === filter.attributeId)
      ),
  };
  const isMissingAttribute = measure !== "count" && !selected;

  const attributeError =
    isSubmitted && isMissingAttribute ? t(`reports.noAttribute.${measure}`) : null;

  function validate() {
    if (!isMissingAttribute) return true;
    setIsSubmitted(true);
    attributeRef.current?.focus();
    return false;
  }

  return (
    <EntityForm
      {...formProps}
      copyKey="reports"
      initialName={initialValues?.name}
      namePlaceholder={t("reports.namePlaceholder")}
      validate={validate}
      onSubmit={(name) => onSubmit({ name, showOnHome, ...definition })}
    >
      {initialValues && isReportBroken(initialValues, categories, attributes) && (
        <p role="alert" className={errorClass}>
          {t("reports.brokenEditing")}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={measureId} label={t("reports.measure")}>
          <select
            id={measureId}
            value={measure}
            onChange={(event) => setMeasure(event.target.value as ReportMeasure)}
            className={fieldClass}
          >
            {REPORT_MEASURES.map((option) => (
              <option key={option} value={option}>
                {t(`reports.measures.${option}`)}
              </option>
            ))}
          </select>
        </Field>

        {measure !== "count" && (
          <Field id={attributeSelectId} label={t("reports.attribute")} error={attributeError}>
            <select
              ref={attributeRef}
              id={attributeSelectId}
              value={selected?.id ?? ""}
              onChange={(event) => setAttributeId(Number(event.target.value))}
              {...fieldErrorProps(attributeSelectId, attributeError)}
              className={fieldClass}
            >
              {candidates.map((attribute) => (
                <option key={attribute.id} value={attribute.id}>
                  {attribute.name}
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field id={categorySelectId} label={t("items.category")}>
          <select
            id={categorySelectId}
            value={categoryId ?? ""}
            onChange={(event) => setCategoryId(Number(event.target.value) || null)}
            className={fieldClass}
          >
            <option value="">{t("items.allCategories")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <fieldset>
        <legend className={`${labelClass} mb-1.5`}>{t("reports.conditions")}</legend>
        <Checkbox
          className="mb-3"
          label={t("reports.favoritesOnly")}
          checked={favoritesOnly}
          onChange={setFavoritesOnly}
        />
        <AttributeFilters
          attributes={usable}
          filters={filters}
          controlsId={previewId}
          onChange={setFilters}
          maxFilters={MAX_REPORT_FILTERS}
          maxValueLength={MAX_REPORT_FILTER_VALUE_LENGTH}
        />
      </fieldset>

      <div
        id={previewId}
        aria-live="polite"
        className="rounded-md border border-dashed border-rule bg-white p-4"
      >
        <p className="text-sm text-muted">{t("reports.preview")}</p>
        {isMissingAttribute ? (
          <p className="mt-1 text-sm text-muted">{t(`reports.noAttribute.${measure}`)}</p>
        ) : (
          <ReportValue report={definition} data={data} />
        )}
      </div>

      <Checkbox label={t("reports.showOnHome")} checked={showOnHome} onChange={setShowOnHome} />
    </EntityForm>
  );
}
