import { CalendarDays, Hash, Type, type LucideIcon } from "lucide-react";
import type { Attribute } from "shared";

export type DataType = Attribute["dataType"];

interface DataTypeOption {
  value: DataType;
  label: string;
  example: string;
  icon: LucideIcon;
}

const DATA_TYPE_OPTIONS: Record<DataType, DataTypeOption> = {
  text: {
    value: "text",
    label: "Text",
    example: "Words, like a publisher or a condition",
    icon: Type,
  },
  number: {
    value: "number",
    label: "Number",
    example: "Amounts, like a price or a year",
    icon: Hash,
  },
  date: { value: "date", label: "Date", example: "Days, like when you got it", icon: CalendarDays },
};

export const DATA_TYPES = Object.values(DATA_TYPE_OPTIONS);

export function getDataType(value: DataType): DataTypeOption {
  return DATA_TYPE_OPTIONS[value];
}
