import type { AttributeDataType } from "shared";

export function formatAttributeValue(value: string, dataType: AttributeDataType, locale: string) {
  if (dataType === "number") {
    const number = Number(value);
    if (value.trim() === "" || !Number.isFinite(number)) return value;
    return new Intl.NumberFormat(locale, {
      useGrouping: false,
      maximumFractionDigits: 20,
    }).format(number);
  }
  if (dataType === "date") {
    const date = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
  }
  return value;
}
