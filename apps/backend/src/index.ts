import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import dotenv from "dotenv";
import { pool } from "./db.js";
import categoryRoutes from "./routes/category.routes.js";
import categoryAttributeRoutes from "./routes/category-attribute.routes.js";
import itemRoutes from "./routes/item.routes.js";
import itemAttributeValueRoutes from "./routes/item-attribute-value.routes.js";
import attributeRoutes from "./routes/attribute.routes.js";
import { handleErrors } from "./middleware/error-handler.js";
import { runMigrations } from "./database/migrations.js";
import { UPLOADS_DIR, UPLOADS_ROUTE } from "./uploads.js";

dotenv.config();

const app = express();
app.use(express.json());

app.use(UPLOADS_ROUTE, express.static(UPLOADS_DIR));

app.use("/api/categories", categoryRoutes);
app.use("/api/categories", categoryAttributeRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/items", itemAttributeValueRoutes);
app.use("/api/attributes", attributeRoutes);

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(500).json({ status: "error", database: "disconnected" });
  }
});

const FRONTEND_DIST =
  process.env.FRONTEND_DIST ?? fileURLToPath(new URL("../../frontend/dist", import.meta.url));
if (existsSync(path.join(FRONTEND_DIST, "index.html"))) {
  app.use(
    "/assets",
    express.static(path.join(FRONTEND_DIST, "assets"), { immutable: true, maxAge: "1y" })
  );
  app.use(express.static(FRONTEND_DIST));
  app.get(/^\/(?!api(\/|$)|uploads\/|health$)/, (req, res) => {
    res.sendFile(path.join(FRONTEND_DIST, "index.html"));
  });
}

app.use(handleErrors);

try {
  await runMigrations();
} catch (error) {
  console.error(
    "Couldn't prepare the database. Check DB_HOST, DB_PORT, DB_USER, DB_PASSWORD and DB_NAME in apps/backend/.env, and that MySQL is running.",
    error
  );
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
