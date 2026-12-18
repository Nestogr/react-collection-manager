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

export async function getValuesByAttribute(attributeId: number): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT value FROM item_attribute_values WHERE attribute_id = ? AND value <> ''",
    [attributeId]
  );
  return rows.map((row) => row.value);
}
