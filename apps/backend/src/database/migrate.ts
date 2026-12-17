import { readFileSync } from "fs";
import mysql from "mysql2/promise";
import type { RowDataPacket } from "mysql2";
import dotenv from "dotenv";

dotenv.config();

const schema = readFileSync("src/database/schema.sql", "utf-8");

const connection = await mysql.createConnection({
  host: process.env.DB_HOST ?? "localhost",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER ?? "",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "",
  multipleStatements: true,
});

async function hasColumn(table: string, column: string): Promise<boolean> {
  const [rows] = await connection.query<RowDataPacket[]>(
    `SELECT 1 FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return rows.length > 0;
}

async function upgradeExistingTables() {
  if (!(await hasColumn("attributes", "options"))) {
    await connection.query("ALTER TABLE attributes ADD COLUMN options TEXT NULL");
  }
  if (!(await hasColumn("attributes", "featured"))) {
    await connection.query(
      "ALTER TABLE attributes ADD COLUMN featured BOOLEAN NOT NULL DEFAULT FALSE"
    );
  }
  await connection.query(
    "ALTER TABLE attributes MODIFY data_type ENUM('text','number','date','list','boolean','url') NOT NULL"
  );
  if (!(await hasColumn("items", "favorite"))) {
    await connection.query("ALTER TABLE items ADD COLUMN favorite BOOLEAN NOT NULL DEFAULT FALSE");
  }
  if (await hasColumn("items", "image")) {
    await connection.query(
      `INSERT INTO item_images (item_id, path, position)
       SELECT items.id, items.image, 0 FROM items
        WHERE items.image IS NOT NULL AND items.image <> ''
          AND NOT EXISTS (SELECT 1 FROM item_images WHERE item_images.item_id = items.id)`
    );
  }
}

await connection.query(schema);
await upgradeExistingTables();
console.log("Migration completed.");
await connection.end();
