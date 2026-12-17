import { Router } from "express";
import { ItemController } from "../controllers/item.controller.js";
import { acceptImages } from "../uploads.js";

const router = Router();

router.get("/", ItemController.list);
router.get("/:id", ItemController.show);
router.post("/", acceptImages, ItemController.create);
router.put("/:id", acceptImages, ItemController.update);
router.patch("/:id/favorite", ItemController.setFavorite);
router.post("/:id/duplicate", ItemController.duplicate);
router.delete("/:id", ItemController.destroy);

export default router;
