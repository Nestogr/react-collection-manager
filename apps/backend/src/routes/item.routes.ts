import { Router } from "express";
import { ItemController } from "../controllers/item.controller.js";
import { acceptImage } from "../uploads.js";

const router = Router();

router.get("/", ItemController.list);
router.get("/:id", ItemController.show);
router.post("/", acceptImage, ItemController.create);
router.put("/:id", acceptImage, ItemController.update);
router.delete("/:id", ItemController.destroy);

export default router;
