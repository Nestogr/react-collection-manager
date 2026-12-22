import { Router } from "express";
import { ReportController } from "../controllers/report.controller.js";

const router = Router();

router.get("/", ReportController.list);
router.post("/", ReportController.create);
router.put("/:id", ReportController.update);
router.delete("/:id", ReportController.destroy);

export default router;
