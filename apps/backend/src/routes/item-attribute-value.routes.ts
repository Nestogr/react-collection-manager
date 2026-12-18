import { Router } from "express";
import { ItemAttributeValueController } from "../controllers/item-attribute-value.controller.js";

const router = Router();

router.get("/:itemId/attributes", ItemAttributeValueController.list);

export default router;
