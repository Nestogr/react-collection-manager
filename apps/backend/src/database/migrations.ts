import { readFileSync } from "node:fs";
import mysql, { type Connection } from "mysql2/promise";
import type { RowDataPacket } from "mysql2";
import { connectionOptions, DATABASE_NAME, hasMysqlCode, OWNED_TABLES } from "../db.js";

const SCHEMA = readFileSync(new URL("./schema.sql", import.meta.url), "utf-8");
const DATA_TYPE_ENUM = "enum('text','number','date','list','boolean','url')";

async function loadColumnTypes(connection: Connection) {
  const [rows] = await connection.query<RowDataPacket[]>(
    `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('users', 'categories', 'attributes', 'items')`
  );
  return new Map<string, string>(
    rows.map((row) => [`${row.TABLE_NAME}.${row.COLUMN_NAME}`, String(row.COLUMN_TYPE)])
  );
}

async function loadIndexNames(connection: Connection) {
  const [rows] = await connection.query<RowDataPacket[]>(
    `SELECT DISTINCT TABLE_NAME, INDEX_NAME FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME IN ('categories', 'attributes')`
  );
  return new Set<string>(rows.map((row) => `${row.TABLE_NAME}.${row.INDEX_NAME}`));
}

// Collections used to be shared by every user; each now belongs to one. Rows that exist before the
// first account (user_id stays NULL) are claimed by the administrator created in the setup.
async function upgradeToMultipleUsers(connection: Connection, columns: Map<string, string>) {
  if (!columns.has("users.role")) {
    await connection.query(
      "ALTER TABLE users ADD COLUMN role ENUM('admin', 'user') NOT NULL DEFAULT 'user'"
    );
    await connection.query("UPDATE users SET role = 'admin'");
  }
  const indexes = await loadIndexNames(connection);
  for (const table of OWNED_TABLES) {
    if (!columns.has(`${table}.user_id`)) {
      await connection.query(
        `ALTER TABLE ${table} ADD COLUMN user_id INT NULL,
           ADD CONSTRAINT fk_${table}_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE`
      );
    }
    const unique = `unique_${table === "categories" ? "category" : "attribute"}_name`;
    if (!indexes.has(`${table}.${unique}`)) {
      await connection.query(`ALTER TABLE ${table} ADD UNIQUE KEY ${unique} (user_id, name)`);
    }
    if (indexes.has(`${table}.name`)) {
      await connection.query(`ALTER TABLE ${table} DROP INDEX name`);
    }
    await connection.query(
      `UPDATE ${table} SET user_id = (SELECT MIN(id) FROM users) WHERE user_id IS NULL`
    );
  }
}

async function upgradeExistingTables(connection: Connection) {
  const columns = await loadColumnTypes(connection);
  await upgradeToMultipleUsers(connection, columns);
  if (!columns.has("attributes.options")) {
    await connection.query("ALTER TABLE attributes ADD COLUMN options TEXT NULL");
  }
  if (!columns.has("attributes.featured")) {
    await connection.query(
      "ALTER TABLE attributes ADD COLUMN featured BOOLEAN NOT NULL DEFAULT FALSE"
    );
  }
  if (!columns.has("attributes.unit")) {
    await connection.query("ALTER TABLE attributes ADD COLUMN unit VARCHAR(20) NULL");
  }
  if (!columns.has("attributes.backlog")) {
    await connection.query(
      "ALTER TABLE attributes ADD COLUMN backlog BOOLEAN NOT NULL DEFAULT FALSE"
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
