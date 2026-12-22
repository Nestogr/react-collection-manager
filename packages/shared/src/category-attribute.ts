import type { AttributeDataType } from "./attribute.js";

export interface CategoryAttribute {
  id: number;
  categoryId: number;
  attributeId: number;
  required: boolean;
}

export interface CategoryAttributeWithAttribute extends CategoryAttribute {
  attributeName: string;
  attributeDataType: AttributeDataType;
  attributeOptions: string[];
  attributeUnit: string;
}
