import type { Request, Response } from "express";
import { authUser } from "../auth.js";
import { orConflict } from "../db.js";
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategoryById,
  updateCategory,
} from "../models/category.model.js";
import { getItemImages } from "../models/item.model.js";
import { removeUploadedImage } from "../uploads.js";
import { notFound, readBody, readId, readName, readOptionalText } from "../validation.js";

const DUPLICATE_NAME = [
  "CATEGORY_NAME_TAKEN",
  "A category with this name already exists.",
] as const;

function readCategoryInput(raw: unknown) {
  const body = readBody(raw);
  return {
    name: readName(body.name, 100),
    description: readOptionalText(body.description, "description"),
  };
}

export class CategoryController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getCategories(authUser(res).id));
  }

  static async show(req: Request, res: Response) {
    const category = await getCategoryById(authUser(res).id, readId(req.params.id, "id"));
    if (!category) throw notFound("category");
    return res.status(200).json(category);
  }

  static async create(req: Request, res: Response) {
    const input = readCategoryInput(req.body);
    const category = await orConflict(
      createCategory(authUser(res).id, input.name, input.description),
      ...DUPLICATE_NAME
    );
    return res.status(201).json(category);
  }

  static async update(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const input = readCategoryInput(req.body);
    const result = await orConflict(
      updateCategory(authUser(res).id, id, input.name, input.description),
      ...DUPLICATE_NAME
    );
    if (result.affectedRows === 0) throw notFound("category");
    return res.status(200).json({ id, ...input });
  }

  static async destroy(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const userId = authUser(res).id;
    const images = await getItemImages(userId, id);
    const result = await deleteCategory(userId, id);
    if (result.affectedRows === 0) throw notFound("category");
    await Promise.all(images.map((image) => removeUploadedImage(image)));
    return res.status(204).json();
  }
}
