import { Router } from "express";
import { ItemAttributeValueController } from "../controllers/item-attribute-value.controller.js";

const router = Router();

router.get("/:itemId/attributes", ItemAttributeValueController.list);
router.put("/:itemId/attributes/:attributeId", ItemAttributeValueController.mark);

export default router;
