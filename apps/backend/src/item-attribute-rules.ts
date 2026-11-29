import type { ItemAttributeValueInput } from "shared";
import { getAttributesByCategory } from "./models/category-attribute.model.js";
import { checkValueType, ValidationError } from "./validation.js";

interface CheckOptions {
  savedValues?: Map<number, string>;
  requireAll?: boolean;
}

export async function checkItemAttributeValues(
  categoryId: number,
  values: ItemAttributeValueInput[],
  { savedValues = new Map(), requireAll = true }: CheckOptions = {}
): Promise<void> {
  const fields = await getAttributesByCategory(categoryId);
  const fieldsById = new Map(fields.map((field) => [field.attributeId, field]));
  const filled = values.filter((entry) => entry.value !== "");

  for (const entry of filled) {
    const field = fieldsById.get(entry.attributeId);
    if (field) {
      checkValueType(entry.value, field.attributeDataType, field.attributeName);
    } else if (savedValues.get(entry.attributeId) !== entry.value) {
      throw new ValidationError(`Attribute ${entry.attributeId} doesn't belong to this category.`);
    }
  }

  if (!requireAll) return;
  const filledIds = new Set(filled.map((entry) => entry.attributeId));
  const missing = fields.filter((field) => field.required && !filledIds.has(field.attributeId));
  if (missing.length > 0) {
    const names = missing.map((field) => field.attributeName).join(", ");
    throw new ValidationError(`${names} ${missing.length === 1 ? "is" : "are"} required.`);
  }
}
