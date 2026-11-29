import type { Request, Response } from "express";
import type { ItemAttributeValueInput } from "shared";
import { isDuplicateEntryError } from "../db.js";
import { createItem, deleteItem, getItemById, getItems, updateItem } from "../models/item.model.js";
import { discardUpload, removeUploadedImage, uploadedImagePath } from "../uploads.js";

const DUPLICATE_NAME_MESSAGE = "An item with this name already exists in this category.";
const INVALID_BODY_MESSAGE =
  "Send name, categoryId, description, image and attributeValues as { attributeId, value } objects.";

interface ItemInput {
  name: string;
  categoryId: number;
  description: string | null;
  image: string | null;
  attributeValues: ItemAttributeValueInput[] | undefined;
}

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

function readItemInput(req: Request): ItemInput | null {
  let body: Record<string, unknown> = req.body ?? {};
  if (typeof body.payload === "string") {
    try {
      body = JSON.parse(body.payload);
    } catch {
      return null;
    }
  }

  const attributeValues = parseAttributeValues(body.attributeValues);
  if (attributeValues === null) return null;

  return {
    name: body.name as string,
    categoryId: body.categoryId as number,
    description: (body.description as string | null | undefined) ?? null,
    image: req.file
      ? uploadedImagePath(req.file)
      : ((body.image as string | null | undefined) ?? null),
    attributeValues,
  };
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
    const input = readItemInput(req);
    if (!input) {
      await discardUpload(req);
      return res.status(400).json({ error: INVALID_BODY_MESSAGE });
    }
    try {
      const result = await createItem(
        input.name,
        input.categoryId,
        input.description,
        input.image,
        input.attributeValues
      );
      return res.status(201).json(result);
    } catch (error) {
      await discardUpload(req);
      return isDuplicateEntryError(error)
        ? res.status(409).json({ error: DUPLICATE_NAME_MESSAGE })
        : res.status(500).json({ error: "Failed to create item" });
    }
  }

  static async update(req: Request, res: Response) {
    const input = readItemInput(req);
    if (!input) {
      await discardUpload(req);
      return res.status(400).json({ error: INVALID_BODY_MESSAGE });
    }
    try {
      const id = Number(req.params.id);
      const previous = await getItemById(id);
      const result = await updateItem(
        id,
        input.name,
        input.categoryId,
        input.description,
        input.image,
        input.attributeValues
      );
      if (result.affectedRows === 0) {
        await discardUpload(req);
        return res.status(404).json({ error: "Item not found" });
      }
      if (previous && previous.image !== input.image) {
        await removeUploadedImage(previous.image);
      }
      return res.status(200).json({
        id,
        name: input.name,
        categoryId: input.categoryId,
        description: input.description,
        image: input.image,
      });
    } catch (error) {
      await discardUpload(req);
      return isDuplicateEntryError(error)
        ? res.status(409).json({ error: DUPLICATE_NAME_MESSAGE })
        : res.status(500).json({ error: "Failed to update item" });
    }
  }

  static async destroy(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      const item = await getItemById(id);
      const result = await deleteItem(id);
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: "Item not found" });
      }
      await removeUploadedImage(item?.image);
      return res.status(204).json();
    } catch {
      return res.status(500).json({ error: "Failed to delete item" });
    }
  }
}
