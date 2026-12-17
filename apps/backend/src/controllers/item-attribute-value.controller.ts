import type { Request, Response } from "express";
import { orConflict } from "../db.js";
import { checkItemAttributeValues } from "../item-attribute-rules.js";
import {
  assignAttribute,
  getAttributesByItem,
  unassignAttribute,
  updateAttribute,
} from "../models/item-attribute-value.model.js";
import { getItemById } from "../models/item.model.js";
import { notFound, readBody, readId, readText, ValidationError } from "../validation.js";

async function requireItem(itemId: number) {
  const item = await getItemById(itemId);
  if (!item) throw notFound("item");
  return item;
}

function readValue(raw: unknown): string {
  const value = readText(readBody(raw).value, "value");
  if (value === "") throw new ValidationError("VALUE_REQUIRED", "value is required.");
  return value;
}

export class ItemAttributeValueController {
  static async list(req: Request, res: Response) {
    const itemId = readId(req.params.itemId, "itemId");
    await requireItem(itemId);
    return res.status(200).json(await getAttributesByItem(itemId));
  }

  static async create(req: Request, res: Response) {
    const itemId = readId(req.params.itemId, "itemId");
    const attributeId = readId(readBody(req.body).attributeId, "attributeId");
    const value = readValue(req.body);
    const item = await requireItem(itemId);
    await checkItemAttributeValues(item.categoryId, [{ attributeId, value }], {
      requireAll: false,
    });
    const created = await orConflict(
      assignAttribute(itemId, attributeId, value),
      "VALUE_ALREADY_SET",
      "This item already has a value for the attribute."
    );
    return res.status(201).json(created);
  }

  static async update(req: Request, res: Response) {
    const itemId = readId(req.params.itemId, "itemId");
    const attributeId = readId(req.params.attributeId, "attributeId");
    const value = readValue(req.body);
    const item = await requireItem(itemId);
    await checkItemAttributeValues(item.categoryId, [{ attributeId, value }], {
      requireAll: false,
    });
    const result = await updateAttribute(itemId, attributeId, value);
    if (result.affectedRows === 0) throw notFound("itemAttributeValue");
    return res.status(200).json({ itemId, attributeId, value });
  }

  static async destroy(req: Request, res: Response) {
    const itemId = readId(req.params.itemId, "itemId");
    const attributeId = readId(req.params.attributeId, "attributeId");
    const result = await unassignAttribute(itemId, attributeId);
    if (result.affectedRows === 0) throw notFound("itemAttributeValue");
    return res.status(204).json();
  }
}
