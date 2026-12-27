import type { Request, Response } from "express";
import { authUser } from "../auth.js";
import { getAttributeById } from "../models/attribute.model.js";
import { getAttributesByItem, saveValue } from "../models/item-attribute-value.model.js";
import { getItemById } from "../models/item.model.js";
import { notFound, readBody, readBoolean, readId, ValidationError } from "../validation.js";

export class ItemAttributeValueController {
  static async list(req: Request, res: Response) {
    const itemId = readId(req.params.itemId, "itemId");
    if (!(await getItemById(authUser(res).id, itemId))) throw notFound("item");
    return res.status(200).json(await getAttributesByItem(itemId));
  }

  // Saves one value on its own, so an item missing other required fields can still be marked.
  static async mark(req: Request, res: Response) {
    const userId = authUser(res).id;
    const itemId = readId(req.params.itemId, "itemId");
    const attributeId = readId(req.params.attributeId, "attributeId");
    const done = readBoolean(readBody(req.body).done, "done");
    const [item, attribute] = await Promise.all([
      getItemById(userId, itemId),
      getAttributeById(userId, attributeId),
    ]);
    if (!item) throw notFound("item");
    if (!attribute) throw notFound("attribute");
    if (!attribute.backlog || !attribute.categoryIds.includes(item.categoryId)) {
      throw new ValidationError(
        "ATTRIBUTE_NOT_IN_BACKLOG",
        "This attribute isn't tracked in the backlog for this item."
      );
    }
    await saveValue(itemId, attributeId, String(done));
    return res.status(204).json();
  }
}
