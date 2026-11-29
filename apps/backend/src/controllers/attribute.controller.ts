import type { Request, Response } from "express";
import { ATTRIBUTE_DATA_TYPES } from "shared";
import { orConflict } from "../db.js";
import {
  createAttribute,
  deleteAttribute,
  getAttributeById,
  getAttributes,
  updateAttribute,
} from "../models/attribute.model.js";
import { notFound, readBody, readId, readName, readOneOf } from "../validation.js";

const DUPLICATE_NAME = [
  "ATTRIBUTE_NAME_TAKEN",
  "An attribute with this name already exists.",
] as const;

function readAttributeInput(raw: unknown) {
  const body = readBody(raw);
  return {
    name: readName(body.name, 100),
    dataType: readOneOf(body.dataType, ATTRIBUTE_DATA_TYPES, "dataType"),
  };
}

export class AttributeController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getAttributes());
  }

  static async show(req: Request, res: Response) {
    const attribute = await getAttributeById(readId(req.params.id, "id"));
    if (!attribute) throw notFound("attribute");
    return res.status(200).json(attribute);
  }

  static async create(req: Request, res: Response) {
    const input = readAttributeInput(req.body);
    const attribute = await orConflict(
      createAttribute(input.name, input.dataType),
      ...DUPLICATE_NAME
    );
    return res.status(201).json(attribute);
  }

  static async update(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const input = readAttributeInput(req.body);
    const result = await orConflict(
      updateAttribute(id, input.name, input.dataType),
      ...DUPLICATE_NAME
    );
    if (result.affectedRows === 0) throw notFound("attribute");
    return res.status(200).json({ id, ...input });
  }

  static async destroy(req: Request, res: Response) {
    const result = await deleteAttribute(readId(req.params.id, "id"));
    if (result.affectedRows === 0) throw notFound("attribute");
    return res.status(204).json();
  }
}
