import type { Request, Response } from "express";
import { authUser } from "../auth.js";
import { getAttributesByItem } from "../models/item-attribute-value.model.js";
import { getItemById } from "../models/item.model.js";
import { notFound, readId } from "../validation.js";

export class ItemAttributeValueController {
  static async list(req: Request, res: Response) {
    const itemId = readId(req.params.itemId, "itemId");
    if (!(await getItemById(authUser(res).id, itemId))) throw notFound("item");
    return res.status(200).json(await getAttributesByItem(itemId));
  }
}
