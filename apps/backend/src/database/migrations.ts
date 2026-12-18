import { readFileSync } from "node:fs";
import mysql, { type Connection } from "mysql2/promise";
import type { RowDataPacket } from "mysql2";
import { connectionOptions, DATABASE_NAME, hasMysqlCode } from "../db.js";

const SCHEMA = readFileSync(new URL("./schema.sql", import.meta.url), "utf-8");
const DATA_TYPE_ENUM = "enum('text','number','date','list','boolean','url')";

async function loadColumnTypes(connection: Connection) {
  const [rows] = await connection.query<RowDataPacket[]>(
    `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('attributes', 'items')`
  );
  return new Map<string, string>(
    rows.map((row) => [`${row.TABLE_NAME}.${row.COLUMN_NAME}`, String(row.COLUMN_TYPE)])
  );
}

async function upgradeExistingTables(connection: Connection) {
  const columns = await loadColumnTypes(connection);
  if (!columns.has("attributes.options")) {
    await connection.query("ALTER TABLE attributes ADD COLUMN options TEXT NULL");
  }
  if (!columns.has("attributes.featured")) {
    await connection.query(
      "ALTER TABLE attributes ADD COLUMN featured BOOLEAN NOT NULL DEFAULT FALSE"
    );
  }
  if (columns.get("attributes.data_type")?.toLowerCase() !== DATA_TYPE_ENUM) {
    await connection.query(`ALTER TABLE attributes MODIFY data_type ${DATA_TYPE_ENUM} NOT NULL`);
  }
  if (!columns.has("items.favorite")) {
    await connection.query("ALTER TABLE items ADD COLUMN favorite BOOLEAN NOT NULL DEFAULT FALSE");
  }
  if (columns.has("items.image")) {
    await connection.query(
      `INSERT INTO item_images (item_id, path, position)
       SELECT items.id, items.image, 0 FROM items
        WHERE items.image IS NOT NULL AND items.image <> ''
          AND NOT EXISTS (SELECT 1 FROM item_images WHERE item_images.item_id = items.id)`
    );
  }
}

async function connectCreatingDatabase(): Promise<Connection> {
  const options = { ...connectionOptions, database: DATABASE_NAME, multipleStatements: true };
  try {
    return await mysql.createConnection(options);
  } catch (error) {
    if (!hasMysqlCode(error, "ER_BAD_DB_ERROR")) throw error;
    const server = await mysql.createConnection(connectionOptions);
    try {
      await server.query(`CREATE DATABASE ${mysql.escapeId(DATABASE_NAME)}`);
    } finally {
      await server.end();
    }
    return mysql.createConnection(options);
  }
}

export async function runMigrations() {
  const connection = await connectCreatingDatabase();
  try {
    await connection.query(SCHEMA);
    await upgradeExistingTables(connection);
  } finally {
    await connection.end();
  }
}
