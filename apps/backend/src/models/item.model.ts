import { pool, withTransaction } from "../db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import type { Item, ItemAttributeValueInput } from "shared";

const SELECT_ITEMS = `
  SELECT items.*,
    (SELECT JSON_ARRAYAGG(attributes.name)
       FROM category_attributes
       JOIN attributes ON attributes.id = category_attributes.attribute_id
       LEFT JOIN item_attribute_values
         ON item_attribute_values.item_id = items.id
        AND item_attribute_values.attribute_id = category_attributes.attribute_id
        AND item_attribute_values.value <> ''
      WHERE category_attributes.category_id = items.category_id
        AND category_attributes.required
        AND item_attribute_values.id IS NULL) AS missing_required
  FROM items`;

function mapItem(row: RowDataPacket): Item {
  const raw: unknown = row.missing_required;
  const missing: string[] = typeof raw === "string" ? JSON.parse(raw) : ((raw as string[]) ?? []);
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    description: row.description,
    image: row.image,
    missingRequired: missing.sort((a, b) => a.localeCompare(b)),
  };
}

export async function getItems(): Promise<Item[]> {
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEMS} ORDER BY items.name`);
  return rows.map(mapItem);
}

export async function getItemById(id: number): Promise<Item | null> {
  const [rows] = await pool.query<RowDataPacket[]>(`${SELECT_ITEMS} WHERE items.id = ?`, [id]);
  return rows[0] ? mapItem(rows[0]) : null;
}

async function replaceAttributeValues(
  connection: PoolConnection,
  itemId: number,
  values: ItemAttributeValueInput[]
): Promise<void> {
  await connection.query("DELETE FROM item_attribute_values WHERE item_id = ?", [itemId]);
  const rows = values
    .filter((entry) => entry.value !== "")
    .map((entry) => [itemId, entry.attributeId, entry.value]);
  if (rows.length > 0) {
    await connection.query(
      "INSERT INTO item_attribute_values (item_id, attribute_id, value) VALUES ?",
      [rows]
    );
  }
}

export async function createItem(
  name: string,
  categoryId: number,
  description: string | null,
  image: string | null,
  attributeValues: ItemAttributeValueInput[]
): Promise<number> {
  return withTransaction(async (connection) => {
    const [result] = await connection.query<ResultSetHeader>(
      "INSERT INTO items (name, category_id, description, image) VALUES (?, ?, ?, ?)",
      [name, categoryId, description, image]
    );
    await replaceAttributeValues(connection, result.insertId, attributeValues);
    return result.insertId;
  });
}

export async function updateItem(
  id: number,
  name: string,
  categoryId: number,
  description: string | null,
  image: string | null,
  attributeValues: ItemAttributeValueInput[]
): Promise<ResultSetHeader> {
  return withTransaction(async (connection) => {
    const [result] = await connection.query<ResultSetHeader>(
      "UPDATE items SET name = ?, description = ?, category_id = ?, image = ? WHERE id = ?",
      [name, description, categoryId, image, id]
    );
    if (result.affectedRows > 0) {
      await replaceAttributeValues(connection, id, attributeValues);
    }
    return result;
  });
}

export async function getItemImagesByCategory(categoryId: number): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT image FROM items WHERE category_id = ? AND image IS NOT NULL",
    [categoryId]
  );
  return rows.map((row) => row.image);
}

export async function deleteItem(id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>("DELETE FROM items WHERE id = ?", [id]);
  return result;
}
