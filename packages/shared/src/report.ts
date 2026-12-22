import type { AttributeDataType } from "./attribute.js";
import type { AttributeFilter } from "./filter.js";

export const REPORT_MEASURES = ["count", "sum", "avg", "min", "max"] as const;

export type ReportMeasure = (typeof REPORT_MEASURES)[number];

/** Whether a measure can be taken on an attribute; counting items takes none. */
export function measureAccepts(measure: ReportMeasure, dataType: AttributeDataType): boolean {
  if (measure === "count") return false;
  return dataType === "number" || (dataType === "date" && (measure === "min" || measure === "max"));
}

export const MAX_REPORT_FILTERS = 20;
export const MAX_REPORT_FILTER_VALUE_LENGTH = 500;

export interface ReportDefinition {
  measure: ReportMeasure;
  /** The attribute being measured; null when counting items. */
  attributeId: number | null;
  categoryId: number | null;
  favoritesOnly: boolean;
  filters: AttributeFilter[];
}

export interface ReportInput extends ReportDefinition {
  name: string;
  /** Also shown above the collection. */
  showOnHome: boolean;
}

export interface Report extends ReportInput {
  id: number;
}
