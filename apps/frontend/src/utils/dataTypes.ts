import {
  CalendarDays,
  Hash,
  Link as LinkIcon,
  List,
  ToggleLeft,
  Type,
  type LucideIcon,
} from "lucide-react";
import type { Attribute } from "shared";

export type DataType = Attribute["dataType"];

interface DataTypeOption {
  value: DataType;
  labelKey: string;
  exampleKey: string;
  icon: LucideIcon;
}

function option(value: DataType, icon: LucideIcon): DataTypeOption {
  return {
    value,
    labelKey: `dataTypes.${value}.label`,
    exampleKey: `dataTypes.${value}.example`,
    icon,
  };
}

const DATA_TYPE_OPTIONS: Record<DataType, DataTypeOption> = {
  text: option("text", Type),
  number: option("number", Hash),
  date: option("date", CalendarDays),
  list: option("list", List),
  boolean: option("boolean", ToggleLeft),
  url: option("url", LinkIcon),
};

export const DATA_TYPES = Object.values(DATA_TYPE_OPTIONS);

export function getDataType(value: DataType): DataTypeOption {
  return DATA_TYPE_OPTIONS[value];
}
