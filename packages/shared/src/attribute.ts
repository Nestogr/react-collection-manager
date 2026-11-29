export const ATTRIBUTE_DATA_TYPES = ["text", "number", "date"] as const;

export type AttributeDataType = (typeof ATTRIBUTE_DATA_TYPES)[number];

export interface Attribute {
  id: number;
  name: string;
  dataType: AttributeDataType;
}
