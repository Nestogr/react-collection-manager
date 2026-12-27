import { pool } from "../db.js";
import type { RowDataPacket } from "mysql2";
import type { ItemAttributeValueWithAttribute } from "shared";

function mapItemAttributeValueWithAttribute(row: RowDataPacket): ItemAttributeValueWithAttribute {
  return {
    id: row.id,
    itemId: row.item_id,
    attributeId: row.attribute_id,
    value: row.value,
    attributeName: row.attribute_name,
  };
}

export async function getAttributesByItem(
  itemId: number
): Promise<ItemAttributeValueWithAttribute[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
       item_attribute_values.id,
       item_attribute_values.item_id,
       item_attribute_values.attribute_id,
       item_attribute_values.value,
       attributes.name AS attribute_name
         FROM item_attribute_values
                  JOIN attributes ON item_attribute_values.attribute_id = attributes.id
         WHERE item_attribute_values.item_id = ?`,
    [itemId]
  );
  return rows.map(mapItemAttributeValueWithAttribute);
}

export async function saveValue(itemId: number, attributeId: number, value: string) {
  await pool.query(
    `INSERT INTO item_attribute_values (item_id, attribute_id, value) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE value = ?`,
    [itemId, attributeId, value, value]
  );
}

// The values some item can show: those of a category that still has the attribute.
export async function getValuesByAttribute(attributeId: number): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT item_attribute_values.value
       FROM item_attribute_values
       JOIN items ON items.id = item_attribute_values.item_id
       JOIN category_attributes
         ON category_attributes.category_id = items.category_id
        AND category_attributes.attribute_id = item_attribute_values.attribute_id
      WHERE item_attribute_values.attribute_id = ? AND item_attribute_values.value <> ''`,
    [attributeId]
  );
  return rows.map((row) => row.value);
}

// Values left behind by unassigning an attribute are kept so assigning it again restores them.
export async function getHiddenValuesByAttribute(
  attributeId: number
): Promise<{ id: number; value: string }[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT item_attribute_values.id, item_attribute_values.value
       FROM item_attribute_values
       JOIN items ON items.id = item_attribute_values.item_id
       LEFT JOIN category_attributes
         ON category_attributes.category_id = items.category_id
        AND category_attributes.attribute_id = item_attribute_values.attribute_id
      WHERE item_attribute_values.attribute_id = ? AND category_attributes.id IS NULL`,
    [attributeId]
  );
  return rows.map((row) => ({ id: row.id, value: row.value }));
}

export async function deleteValues(ids: number[]): Promise<void> {
  if (ids.length > 0) await pool.query("DELETE FROM item_attribute_values WHERE id IN (?)", [ids]);
}
