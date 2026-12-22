import type { Request, Response } from "express";
import { MAX_ITEM_IMAGES, type Item, type ItemValue } from "shared";
import { authUser } from "../auth.js";
import { orConflict } from "../db.js";
import { checkItemAttributeValues } from "../item-attribute-rules.js";
import { getCategoryById } from "../models/category.model.js";
import {
  createItem,
  deleteItem,
  getItemById,
  getItemNamesByCategory,
  getItems,
  setItemFavorite,
  updateItem,
  type ItemFields,
} from "../models/item.model.js";
import {
  copyUploadedImage,
  isUploadedPath,
  removeUploadedImage,
  uploadedFiles,
  uploadedImagePath,
} from "../uploads.js";
import {
  notFound,
  readBody,
  readBoolean,
  readId,
  readName,
  readOptionalText,
  readText,
  HttpError,
  ValidationError,
} from "../validation.js";

const DUPLICATE_NAME = [
  "ITEM_NAME_TAKEN",
  "An item with this name already exists in this category.",
] as const;

const UPLOAD_REFERENCE = /^upload:(\d+)$/;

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

function readImages(value: unknown, previous: string[], files: Express.Multer.File[]): string[] {
  if (value === undefined || value === null) return files.map(uploadedImagePath);
  if (!Array.isArray(value)) {
    throw new ValidationError("IMAGES_NOT_LIST", "images must be a list of image paths or links.");
  }
  if (value.length > MAX_ITEM_IMAGES) {
    throw new ValidationError(
      "IMAGE_TOO_MANY",
      `An item can have up to ${MAX_ITEM_IMAGES} images.`,
      {
        max: MAX_ITEM_IMAGES,
      }
    );
  }
  const images: string[] = [];
  for (const [index, entry] of value.entries()) {
    const image = readText(entry, `images[${index}]`);
    const reference = UPLOAD_REFERENCE.exec(image);
    const file = reference ? files[Number(reference[1])] : undefined;
    let resolved: string;
    if (reference) {
      if (!file) {
        throw new ValidationError(
          "IMAGE_REFERENCE_INVALID",
          `images[${index}] has no matching file.`
        );
      }
      resolved = uploadedImagePath(file);
    } else if (isUploadedPath(image)) {
      if (!previous.includes(image)) {
        throw new ValidationError(
          "IMAGE_REFERENCE_INVALID",
          `images[${index}] isn't one of this item's images.`
        );
      }
      resolved = image;
    } else if (/^https?:\/\//i.test(image)) {
      if (image.length > 255) {
        throw new ValidationError(
          "IMAGE_LINK_TOO_LONG",
          "An image link can't be longer than 255 characters.",
          {
            max: 255,
          }
        );
      }
      resolved = image;
    } else {
      throw new ValidationError(
        "IMAGE_NOT_LINK",
        "image must be a link starting with http:// or https://."
      );
    }
    if (!images.includes(resolved)) images.push(resolved);
  }
  return images;
}

function readAttributeValues(raw: unknown): ItemValue[] {
  if (!Array.isArray(raw)) {
    throw new ValidationError(
      "ATTRIBUTE_VALUES_NOT_LIST",
      "attributeValues must be a list of { attributeId, value } objects."
    );
  }
  const values: ItemValue[] = [];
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

async function discardUnusedUploads(req: Request, images: string[]) {
  await Promise.all(
    uploadedFiles(req)
      .map(uploadedImagePath)
      .filter((path) => !images.includes(path))
      .map((path) => removeUploadedImage(path))
  );
}

async function readItemInput(req: Request, userId: number, previous: Item | null) {
  const body = readItemBody(req);
  const fields: ItemFields = {
    name: readName(body.name, 150),
    categoryId: readId(body.categoryId, "categoryId"),
    description: readOptionalText(body.description, "description"),
    images: readImages(body.images, previous?.images ?? [], uploadedFiles(req)),
    favorite: readBoolean(body.favorite, "favorite", previous?.favorite ?? false),
  };
  const attributeValues = readAttributeValues(body.attributeValues);
  if (!(await getCategoryById(userId, fields.categoryId))) {
    throw new ValidationError("UNKNOWN_CATEGORY", "categoryId doesn't match any category.");
  }
  const saved = previous?.categoryId === fields.categoryId ? previous.values : [];
  await checkItemAttributeValues(fields.categoryId, attributeValues, {
    savedValues: new Map(saved.map((entry) => [entry.attributeId, entry.value])),
  });
  return { fields, attributeValues };
}

function savedItem(id: number, fields: ItemFields, values: ItemValue[]): Item {
  return {
    id,
    ...fields,
    values: values.filter((entry) => entry.value !== ""),
    missingRequired: [],
  };
}

async function uniqueCopyName(name: string, categoryId: number): Promise<string> {
  const suffixes = ["(copy)", ...Array.from({ length: 98 }, (_, index) => `(copy ${index + 2})`)];
  const existing = new Set(
    (await getItemNamesByCategory(categoryId)).map((existingName) =>
      existingName.toLocaleLowerCase()
    )
  );
  for (const suffix of suffixes) {
    const candidate = `${name.slice(0, 150 - suffix.length - 1)} ${suffix}`;
    if (!existing.has(candidate.toLocaleLowerCase())) return candidate;
  }
  throw new ValidationError("ITEM_NAME_TAKEN", "Too many copies of this item already exist.");
}

export class ItemController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getItems(authUser(res).id));
  }

  static async show(req: Request, res: Response) {
    const item = await getItemById(authUser(res).id, readId(req.params.id, "id"));
    if (!item) throw notFound("item");
    return res.status(200).json(item);
  }

  static async create(req: Request, res: Response) {
    const { fields, attributeValues } = await readItemInput(req, authUser(res).id, null);
    const id = await orConflict(createItem(fields, attributeValues), ...DUPLICATE_NAME);
    await discardUnusedUploads(req, fields.images);
    return res.status(201).json(savedItem(id, fields, attributeValues));
  }

  static async update(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const userId = authUser(res).id;
    const previous = await getItemById(userId, id);
    if (!previous) throw notFound("item");
    const { fields, attributeValues } = await readItemInput(req, userId, previous);
    const result = await orConflict(
      updateItem(userId, id, fields, attributeValues),
      ...DUPLICATE_NAME
    );
    if (result.affectedRows === 0) throw notFound("item");
    await Promise.all([
      discardUnusedUploads(req, fields.images),
      ...previous.images
        .filter((image) => !fields.images.includes(image))
        .map((image) => removeUploadedImage(image)),
    ]);
    return res.status(200).json(savedItem(id, fields, attributeValues));
  }

  static async setFavorite(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const favorite = readBoolean(readBody(req.body).favorite, "favorite");
    const userId = authUser(res).id;
    const result = await setItemFavorite(userId, id, favorite);
    if (result.affectedRows === 0) throw notFound("item");
    const item = await getItemById(userId, id);
    if (!item) throw notFound("item");
    return res.status(200).json(item);
  }

  static async duplicate(req: Request, res: Response) {
    const userId = authUser(res).id;
    const source = await getItemById(userId, readId(req.params.id, "id"));
    if (!source) throw notFound("item");
    const name = await uniqueCopyName(source.name, source.categoryId);
    const copies = await Promise.allSettled(source.images.map((image) => copyUploadedImage(image)));
    const images = copies.flatMap((copy) => (copy.status === "fulfilled" ? [copy.value] : []));
    if (images.length !== copies.length) {
      await Promise.all(images.map((image) => removeUploadedImage(image)));
      throw new HttpError(500, "SERVER_ERROR", "The images couldn't be copied.");
    }
    const fields: ItemFields = {
      name,
      categoryId: source.categoryId,
      description: source.description,
      images,
      favorite: false,
    };
    try {
      const id = await orConflict(createItem(fields, source.values), ...DUPLICATE_NAME);
      const copy = await getItemById(userId, id);
      return res.status(201).json(copy ?? savedItem(id, fields, source.values));
    } catch (error) {
      await Promise.all(images.map((image) => removeUploadedImage(image)));
      throw error;
    }
  }

  static async destroy(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const userId = authUser(res).id;
    const item = await getItemById(userId, id);
    const result = await deleteItem(userId, id);
    if (result.affectedRows === 0) throw notFound("item");
    await Promise.all((item?.images ?? []).map((image) => removeUploadedImage(image)));
    return res.status(204).json();
  }
}
