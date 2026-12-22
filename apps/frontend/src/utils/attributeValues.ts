import type { AttributeDataType } from "shared";
import type { Attribute, Item } from "shared";
import i18n from "../i18n";

export function withUnit(text: string, unit: string) {
  return unit ? `${text} ${unit}` : text;
}

export function formatAttributeValue(
  value: string,
  dataType: AttributeDataType,
  locale: string,
  unit = ""
) {
  if (dataType === "number") {
    const number = Number(value);
    if (value.trim() === "" || !Number.isFinite(number)) return value;
    const text = new Intl.NumberFormat(locale, {
      useGrouping: false,
      maximumFractionDigits: 20,
    }).format(number);
    return withUnit(text, unit);
  }
  if (dataType === "date") {
    const date = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
  }
  if (dataType === "boolean") {
    return i18n.t(value === "true" ? "common.yes" : "common.no");
  }
  return value;
}

export function displayValue(item: Item, attribute: Attribute, locale: string): string | undefined {
  const value = item.values.find((entry) => entry.attributeId === attribute.id)?.value;
  return value
    ? formatAttributeValue(value, attribute.dataType, locale, attribute.unit)
    : undefined;
}
