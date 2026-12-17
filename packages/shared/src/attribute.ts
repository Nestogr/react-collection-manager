export const ATTRIBUTE_DATA_TYPES = ["text", "number", "date", "list", "boolean", "url"] as const;

export type AttributeDataType = (typeof ATTRIBUTE_DATA_TYPES)[number];

export const MAX_ATTRIBUTE_OPTIONS = 50;

export const BOOLEAN_VALUES = ["true", "false"] as const;

export interface Attribute {
  id: number;
  name: string;
  dataType: AttributeDataType;
  options: string[];
  featured: boolean;
}
