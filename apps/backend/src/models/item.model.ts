import { pool, withTransaction } from "../db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import type { Item, ItemValue } from "shared";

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
  FROM items
  JOIN categories ON categories.id = items.category_id`;

export interface ItemFields {
  name: string;
  categoryId: number;
  description: string | null;
  images: string[];
  favorite: boolean;
}

function mapItem(
  row: RowDataPacket,
  images: Map<number, string[]>,
  values: Map<number, ItemValue[]>
): Item {
  const raw: unknown = row.missing_required;
  const missing: string[] = typeof raw === "string" ? JSON.parse(raw) : ((raw as string[]) ?? []);
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    description: row.description,
    images: images.get(row.id) ?? [],
    favorite: Boolean(row.favorite),
    values: values.get(row.id) ?? [],
    missingRequired: missing.sort((a, b) => a.localeCompare(b)),
  };
}

function groupBy<T>(rows: T[], key: (row: T) => number): Map<number, T[]> {
  const groups = new Map<number, T[]>();
  for (const row of rows) {
    const group = groups.get(key(row)) ?? [];
    group.push(row);
    groups.set(key(row), group);
  }
  return groups;
}

async function loadRelations(itemIds: number[]) {
  const [[imageRows], [valueRows]] = await Promise.all([
    pool.query<RowDataPacket[]>(
      "SELECT item_id, path FROM item_images WHERE item_id IN (?) ORDER BY item_id, position",
      [itemIds]
    ),
    pool.query<RowDataPacket[]>(
      "SELECT item_id, attribute_id, value FROM item_attribute_values WHERE item_id IN (?)",
      [itemIds]
    ),
  ]);
  const images = new Map(
    [...groupBy(imageRows, (row) => row.item_id)].map(([id, rows]) => [
      id,
      rows.map((row) => row.path as string),
    ])
  );
  const values = new Map(
    [...groupBy(valueRows, (row) => row.item_id)].map(([id, rows]) => [
      id,
      rows.map((row) => ({ attributeId: row.attribute_id as number, value: row.value as string })),
    ])
  );
  return { images, values };
}

async function mapRows(rows: RowDataPacket[]): Promise<Item[]> {
  if (rows.length === 0) return [];
  const { images, values } = await loadRelations(rows.map((row) => row.id));
  return rows.map((row) => mapItem(row, images, values));
}

export async function getItems(userId: number): Promise<Item[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${SELECT_ITEMS} WHERE categories.user_id = ? ORDER BY items.name`,
    [userId]
  );
  return mapRows(rows);
}

export async function getItemById(userId: number, id: number): Promise<Item | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${SELECT_ITEMS} WHERE items.id = ? AND categories.user_id = ?`,
    [id, userId]
  );
  return (await mapRows(rows))[0] ?? null;
}

export async function getItemNamesByCategory(categoryId: number): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>("SELECT name FROM items WHERE category_id = ?", [
    categoryId,
  ]);
  return rows.map((row) => row.name);
}

async function replaceAttributeValues(
  connection: PoolConnection,
  itemId: number,
  values: ItemValue[]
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

async function replaceImages(
  connection: PoolConnection,
  itemId: number,
  images: string[]
): Promise<void> {
  await connection.query("DELETE FROM item_images WHERE item_id = ?", [itemId]);
  if (images.length > 0) {
    await connection.query("INSERT INTO item_images (item_id, path, position) VALUES ?", [
      images.map((path, position) => [itemId, path, position]),
    ]);
  }
}

export async function createItem(fields: ItemFields, values: ItemValue[]): Promise<number> {
  return withTransaction(async (connection) => {
    const [result] = await connection.query<ResultSetHeader>(
      "INSERT INTO items (name, category_id, description, favorite) VALUES (?, ?, ?, ?)",
      [fields.name, fields.categoryId, fields.description, fields.favorite]
    );
    await replaceAttributeValues(connection, result.insertId, values);
    await replaceImages(connection, result.insertId, fields.images);
    return result.insertId;
  });
}

export async function updateItem(
  userId: number,
  id: number,
  fields: ItemFields,
  values: ItemValue[]
): Promise<ResultSetHeader> {
  return withTransaction(async (connection) => {
    const [result] = await connection.query<ResultSetHeader>(
      `UPDATE items JOIN categories ON categories.id = items.category_id
          SET items.name = ?, items.description = ?, items.category_id = ?, items.favorite = ?
        WHERE items.id = ? AND categories.user_id = ?`,
      [fields.name, fields.description, fields.categoryId, fields.favorite, id, userId]
    );
    if (result.affectedRows > 0) {
      await replaceAttributeValues(connection, id, values);
      await replaceImages(connection, id, fields.images);
    }
    return result;
  });
}

export async function setItemFavorite(
  userId: number,
  id: number,
  favorite: boolean
): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE items JOIN categories ON categories.id = items.category_id
        SET items.favorite = ? WHERE items.id = ? AND categories.user_id = ?`,
    [favorite, id, userId]
  );
  return result;
}

export async function getItemImages(userId: number, categoryId?: number): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT item_images.path FROM item_images
       JOIN items ON items.id = item_images.item_id
       JOIN categories ON categories.id = items.category_id
      WHERE categories.user_id = ?${categoryId === undefined ? "" : " AND items.category_id = ?"}`,
    categoryId === undefined ? [userId] : [userId, categoryId]
  );
  return rows.map((row) => row.path);
}

export async function deleteItem(userId: number, id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    `DELETE items FROM items JOIN categories ON categories.id = items.category_id
      WHERE items.id = ? AND categories.user_id = ?`,
    [id, userId]
  );
  return result;
}
