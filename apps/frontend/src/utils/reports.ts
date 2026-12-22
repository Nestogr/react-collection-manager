import {
  isValueOfType,
  measureAccepts,
  operatorsFor,
  type Attribute,
  type AttributeFilter,
  type Category,
  type Item,
  type ReportDefinition,
  type ReportMeasure,
} from "shared";
import { formatAttributeValue, withUnit } from "./attributeValues";
import { compareValues, matchesFilters, valueOfAttribute } from "./collectionFilters";

interface ReportResult {
  /** null when no item has a value to work with. */
  value: number | string | null;
  matched: number;
  withValue: number;
}

export function measurableAttributes(measure: ReportMeasure, attributes: Attribute[]) {
  return attributes.filter(({ dataType }) => measureAccepts(measure, dataType));
}

// The attributes some item in scope can have a value for.
export function usableAttributes(attributes: Attribute[], categoryId: number | null) {
  return attributes.filter(({ categoryIds }) =>
    categoryId === null ? categoryIds.length > 0 : categoryIds.includes(categoryId)
  );
}

export function isFilterValid(filter: AttributeFilter, attributes: Attribute[]): boolean {
  const attribute = attributes.find(({ id }) => id === filter.attributeId);
  if (!attribute || !operatorsFor(attribute.dataType).includes(filter.operator)) return false;
  return (
    filter.operator === "contains" ||
    isValueOfType(filter.value, attribute.dataType, attribute.options)
  );
}

// A report outlives the things it points at: they can be deleted, change type or be unassigned.
export function isReportBroken(
  report: ReportDefinition,
  categories: Category[],
  attributes: Attribute[]
): boolean {
  if (report.categoryId !== null && !categories.some(({ id }) => id === report.categoryId)) {
    return true;
  }
  const usable = usableAttributes(attributes, report.categoryId);
  if (
    report.measure !== "count" &&
    !measurableAttributes(report.measure, usable).some(({ id }) => id === report.attributeId)
  ) {
    return true;
  }
  return !report.filters.every((filter) => isFilterValid(filter, usable));
}

export function runReport(
  report: ReportDefinition,
  items: Item[],
  attributes: Attribute[]
): ReportResult {
  // Values of an attribute unassigned from the item's category are kept, but don't count.
  const assigned = new Map(attributes.map(({ id, categoryIds }) => [id, new Set(categoryIds)]));
  const visible = items.map((item) => ({
    ...item,
    values: item.values.filter(({ attributeId }) =>
      assigned.get(attributeId)?.has(item.categoryId)
    ),
  }));
  const matched = visible.filter(
    (item) =>
      (report.categoryId === null || item.categoryId === report.categoryId) &&
      (!report.favoritesOnly || item.favorite) &&
      matchesFilters(item, report.filters, attributes)
  );
  const { measure, attributeId } = report;
  if (measure === "count" || attributeId === null) {
    return { value: matched.length, matched: matched.length, withValue: matched.length };
  }

  const attribute = attributes.find(({ id }) => id === attributeId);
  // A value left over from a previous type would turn a sum into NaN.
  const values = matched.flatMap((item) => {
    const value = valueOfAttribute(item, attributeId);
    return value !== undefined &&
      attribute &&
      isValueOfType(value, attribute.dataType, attribute.options)
      ? [value]
      : [];
  });
  const counts = { matched: matched.length, withValue: values.length };
  if (measure === "sum" || measure === "avg") {
    const sum = values.reduce((total, value) => total + Number(value), 0);
    if (measure === "sum") return { ...counts, value: sum };
    return { ...counts, value: values.length === 0 ? null : sum / values.length };
  }

  const isDate = attribute?.dataType === "date";
  const sorted = values.sort((a, b) => compareValues(isDate ? "date" : "number", a, b));
  const extreme = measure === "min" ? sorted[0] : sorted.at(-1);
  if (extreme === undefined) return { ...counts, value: null };
  return { ...counts, value: isDate ? extreme : Number(extreme) };
}

export function formatReportValue(
  value: number | string,
  measure: ReportMeasure,
  locale: string,
  unit = ""
): string {
  if (typeof value === "string") return formatAttributeValue(value, "date", locale);
  // An extreme is one item's own value (a year, say), so it reads as it does on the item.
  if (measure === "min" || measure === "max") {
    return formatAttributeValue(String(value), "number", locale, unit);
  }
  // Two decimals would turn a small measurement into 0.
  const precision =
    Math.abs(value) < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 2 };
  const text = new Intl.NumberFormat(locale, precision).format(value);
  return withUnit(text, unit);
}
