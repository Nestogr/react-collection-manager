import type { Request, Response } from "express";
import { authUser } from "../auth.js";
import { orConflict } from "../db.js";
import { getAttributeById } from "../models/attribute.model.js";
import {
  assignAttribute,
  getAttributesByCategory,
  unassignAttribute,
  updateAttribute,
} from "../models/category-attribute.model.js";
import { getCategoryById } from "../models/category.model.js";
import { notFound, readBody, readBoolean, readId, ValidationError } from "../validation.js";

async function requireCategory(userId: number, categoryId: number) {
  if (!(await getCategoryById(userId, categoryId))) throw notFound("category");
}

export class CategoryAttributeController {
  static async list(req: Request, res: Response) {
    const categoryId = readId(req.params.categoryId, "categoryId");
    await requireCategory(authUser(res).id, categoryId);
    return res.status(200).json(await getAttributesByCategory(categoryId));
  }

  static async create(req: Request, res: Response) {
    const categoryId = readId(req.params.categoryId, "categoryId");
    const body = readBody(req.body);
    const attributeId = readId(body.attributeId, "attributeId");
    const required = readBoolean(body.required, "required", false);
    const userId = authUser(res).id;
    await requireCategory(userId, categoryId);
    if (!(await getAttributeById(userId, attributeId))) {
      throw new ValidationError("UNKNOWN_ATTRIBUTE", "attributeId doesn't match any attribute.");
    }
    const relation = await orConflict(
      assignAttribute(categoryId, attributeId, required),
      "ATTRIBUTE_ALREADY_ASSIGNED",
      "This attribute is already assigned to the category."
    );
    return res.status(201).json(relation);
  }

  static async update(req: Request, res: Response) {
    const categoryId = readId(req.params.categoryId, "categoryId");
    const attributeId = readId(req.params.attributeId, "attributeId");
    const required = readBoolean(readBody(req.body).required, "required");
    await requireCategory(authUser(res).id, categoryId);
    const result = await updateAttribute(categoryId, attributeId, required);
    if (result.affectedRows === 0) throw notFound("categoryAttribute");
    return res.status(200).json({ categoryId, attributeId, required });
  }

  static async destroy(req: Request, res: Response) {
    const categoryId = readId(req.params.categoryId, "categoryId");
    const attributeId = readId(req.params.attributeId, "attributeId");
    await requireCategory(authUser(res).id, categoryId);
    const result = await unassignAttribute(categoryId, attributeId);
    if (result.affectedRows === 0) throw notFound("categoryAttribute");
    return res.status(204).json();
  }
}
