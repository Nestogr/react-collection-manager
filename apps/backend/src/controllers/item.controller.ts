import type { Request, Response } from "express";
import type { ItemAttributeValueInput } from "shared";
import { isDuplicateEntryError } from "../db.js";
import { createItem, deleteItem, getItemById, getItems, updateItem } from "../models/item.model.js";

const DUPLICATE_NAME_MESSAGE = "An item with this name already exists in this category.";
const INVALID_VALUES_MESSAGE = "attributeValues must be a list of { attributeId, value } objects.";

function parseAttributeValues(raw: unknown): ItemAttributeValueInput[] | null | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) return null;
  const values: ItemAttributeValueInput[] = [];
  for (const entry of raw) {
    const candidate = entry as Partial<ItemAttributeValueInput> | null;
    if (typeof candidate?.attributeId !== "number" || typeof candidate.value !== "string") {
      return null;
    }
    values.push({ attributeId: candidate.attributeId, value: candidate.value });
  }
  return values;
}

export class ItemController {
  static async list(req: Request, res: Response) {
    try {
      const response = await getItems();
      return res.status(200).json(response);
    } catch {
      return res.status(500).json({ error: "Failed to fetch items" });
    }
  }

  static async show(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const response = await getItemById(id);
      return response
        ? res.status(200).json(response)
        : res.status(404).json({ error: "Item not found" });
    } catch {
      return res.status(500).json({ error: "Failed to fetch item" });
    }
  }

  static async create(req: Request, res: Response) {
    const attributeValues = parseAttributeValues(req.body.attributeValues);
    if (attributeValues === null) {
      return res.status(400).json({ error: INVALID_VALUES_MESSAGE });
    }
    try {
      const result = await createItem(
        req.body.name,
        req.body.categoryId,
        req.body.description ?? null,
        req.body.image ?? null,
        attributeValues
      );
      return res.status(201).json(result);
    } catch (error) {
      return isDuplicateEntryError(error)
        ? res.status(409).json({ error: DUPLICATE_NAME_MESSAGE })
        : res.status(500).json({ error: "Failed to create item" });
    }
  }

  static async update(req: Request, res: Response) {
    const attributeValues = parseAttributeValues(req.body.attributeValues);
    if (attributeValues === null) {
      return res.status(400).json({ error: INVALID_VALUES_MESSAGE });
    }
    try {
      const id = Number(req.params.id);
      const result = await updateItem(
        id,
        req.body.name,
        req.body.categoryId,
        req.body.description ?? null,
        req.body.image ?? null,
        attributeValues
      );
      return result.affectedRows === 0
        ? res.status(404).json({ error: "Item not found" })
        : res.status(200).json({
            id,
            name: req.body.name,
            categoryId: req.body.categoryId,
            description: req.body.description ?? null,
            image: req.body.image ?? null,
          });
    } catch (error) {
      return isDuplicateEntryError(error)
        ? res.status(409).json({ error: DUPLICATE_NAME_MESSAGE })
        : res.status(500).json({ error: "Failed to update item" });
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const result = await deleteItem(id);
      return result.affectedRows === 0
        ? res.status(404).json({ error: "Item not found" })
        : res.status(204).json();
    } catch {
      return res.status(500).json({ error: "Failed to delete item" });
    }
  }
}
