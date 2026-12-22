import { BOOLEAN_VALUES, type AttributeDataType } from "./attribute.js";

export const FILTER_OPERATORS = ["contains", "eq", "gt", "lt"] as const;

export type FilterOperator = (typeof FILTER_OPERATORS)[number];

export interface AttributeFilter {
  attributeId: number;
  operator: FilterOperator;
  value: string;
}

export function operatorsFor(dataType: AttributeDataType): FilterOperator[] {
  if (dataType === "number" || dataType === "date") return ["eq", "gt", "lt"];
  if (dataType === "list" || dataType === "boolean") return ["eq"];
  return ["contains"];
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValueOfType(
  value: string,
  dataType: AttributeDataType,
  options: readonly string[] = []
): boolean {
  switch (dataType) {
    case "number":
      return value !== "" && Number.isFinite(Number(value));
    case "date":
      return isIsoDate(value);
    case "boolean":
      return (BOOLEAN_VALUES as readonly string[]).includes(value);
    case "url":
      return isHttpUrl(value);
    case "list":
      return options.includes(value);
    case "text":
      return true;
  }
}
