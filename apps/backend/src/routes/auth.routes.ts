import { Router } from "express";
import { AuthController } from "../controllers/auth.controller.js";

const router = Router();

router.get("/status", AuthController.status);
router.post("/setup", AuthController.setup);
router.post("/login", AuthController.login);
router.post("/logout", AuthController.logout);

export default router;
