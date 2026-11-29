import type { Request, Response } from "express";
import type { Item, ItemAttributeValueInput } from "shared";
import { orConflict } from "../db.js";
import { checkItemAttributeValues } from "../item-attribute-rules.js";
import { getCategoryById } from "../models/category.model.js";
import { getAttributesByItem } from "../models/item-attribute-value.model.js";
import { createItem, deleteItem, getItemById, getItems, updateItem } from "../models/item.model.js";
import { removeUploadedImage, uploadedImagePath } from "../uploads.js";
import {
  notFound,
  readBody,
  readId,
  readName,
  readOptionalText,
  readText,
  ValidationError,
} from "../validation.js";

const DUPLICATE_NAME = [
  "ITEM_NAME_TAKEN",
  "An item with this name already exists in this category.",
] as const;

function readItemBody(req: Request) {
  const body = readBody(req.body ?? {});
  if (typeof body.payload !== "string") return body;
  let payload: unknown;
  try {
    payload = JSON.parse(body.payload);
  } catch {
    throw new ValidationError("INVALID_PAYLOAD", "payload must be valid JSON.");
  }
  return readBody(payload);
}

function readImage(value: unknown, currentImage: string | null): string | null {
  const image = readOptionalText(value, "image", 255);
  if (image === null || image === currentImage) return image;
  if (!/^https?:\/\//i.test(image)) {
    throw new ValidationError(
      "IMAGE_NOT_LINK",
      "image must be a link starting with http:// or https://."
    );
  }
  return image;
}

function readAttributeValues(raw: unknown): ItemAttributeValueInput[] {
  if (!Array.isArray(raw)) {
    throw new ValidationError(
      "ATTRIBUTE_VALUES_NOT_LIST",
      "attributeValues must be a list of { attributeId, value } objects."
    );
  }
  const values: ItemAttributeValueInput[] = [];
  for (const [index, entry] of raw.entries()) {
    const body = readBody(entry);
    const attributeId = readId(body.attributeId, `attributeValues[${index}].attributeId`);
    if (values.some((value) => value.attributeId === attributeId)) {
      throw new ValidationError(
        "ATTRIBUTE_VALUE_REPEATED",
        `attributeValues has more than one value for attribute ${attributeId}.`,
        { attributeId }
      );
    }
    values.push({ attributeId, value: readText(body.value, `attributeValues[${index}].value`) });
  }
  return values;
}

async function readItemInput(req: Request, previous: Item | null) {
  const body = readItemBody(req);
  const input = {
    name: readName(body.name, 150),
    categoryId: readId(body.categoryId, "categoryId"),
    description: readOptionalText(body.description, "description"),
    image: req.file ? uploadedImagePath(req.file) : readImage(body.image, previous?.image ?? null),
    attributeValues: readAttributeValues(body.attributeValues),
  };
  if (!(await getCategoryById(input.categoryId))) {
    throw new ValidationError("UNKNOWN_CATEGORY", "categoryId doesn't match any category.");
  }
  const saved =
    previous?.categoryId === input.categoryId ? await getAttributesByItem(previous.id) : [];
  await checkItemAttributeValues(input.categoryId, input.attributeValues, {
    savedValues: new Map(saved.map((entry) => [entry.attributeId, entry.value])),
  });
  return input;
}

function savedItem(id: number, fields: Omit<Item, "id" | "missingRequired">): Item {
  return { id, ...fields, missingRequired: [] };
}

export class ItemController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getItems());
  }

  static async show(req: Request, res: Response) {
    const item = await getItemById(readId(req.params.id, "id"));
    if (!item) throw notFound("item");
    return res.status(200).json(item);
  }

  static async create(req: Request, res: Response) {
    const { attributeValues, ...fields } = await readItemInput(req, null);
    const id = await orConflict(
      createItem(fields.name, fields.categoryId, fields.description, fields.image, attributeValues),
      ...DUPLICATE_NAME
    );
    return res.status(201).json(savedItem(id, fields));
  }

  static async update(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const previous = await getItemById(id);
    if (!previous) throw notFound("item");
    const { attributeValues, ...fields } = await readItemInput(req, previous);
    const result = await orConflict(
      updateItem(
        id,
        fields.name,
        fields.categoryId,
        fields.description,
        fields.image,
        attributeValues
      ),
      ...DUPLICATE_NAME
    );
    if (result.affectedRows === 0) throw notFound("item");
    if (previous.image !== fields.image) {
      await removeUploadedImage(previous.image);
    }
    return res.status(200).json(savedItem(id, fields));
  }

  static async destroy(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const item = await getItemById(id);
    const result = await deleteItem(id);
    if (result.affectedRows === 0) throw notFound("item");
    await removeUploadedImage(item?.image);
    return res.status(204).json();
  }
}
