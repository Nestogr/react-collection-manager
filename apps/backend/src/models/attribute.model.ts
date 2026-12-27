import { pool } from "../db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { Attribute, AttributeDataType } from "shared";

export interface AttributeFields {
  name: string;
  dataType: AttributeDataType;
  options: string[];
  featured: boolean;
  unit: string;
  backlog: boolean;
}

export function parseOptions(raw: unknown): string[] {
  if (typeof raw !== "string" || raw === "") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((option) => typeof option === "string") : [];
  } catch {
    return [];
  }
}

function mapAttribute(row: RowDataPacket): Attribute {
  return {
    id: row.id,
    name: row.name,
    dataType: row.data_type,
    options: parseOptions(row.options),
    featured: Boolean(row.featured),
    unit: row.unit ?? "",
    backlog: Boolean(row.backlog),
    categoryIds:
      typeof row.category_ids === "string"
        ? JSON.parse(row.category_ids)
        : (row.category_ids ?? []),
  };
}

const SELECT_ATTRIBUTES = `
  SELECT attributes.*,
    (SELECT JSON_ARRAYAGG(category_id) FROM category_attributes
      WHERE attribute_id = attributes.id) AS category_ids
  FROM attributes`;

function storedOptions(fields: AttributeFields): string | null {
  return fields.dataType === "list" ? JSON.stringify(fields.options) : null;
}

export async function getAttributes(userId: number): Promise<Attribute[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${SELECT_ATTRIBUTES} WHERE user_id = ? ORDER BY name`,
    [userId]
  );
  return rows.map(mapAttribute);
}

export async function getAttributeById(userId: number, id: number): Promise<Attribute | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `${SELECT_ATTRIBUTES} WHERE id = ? AND user_id = ?`,
    [id, userId]
  );
  return rows[0] ? mapAttribute(rows[0]) : null;
}

export async function createAttribute(userId: number, fields: AttributeFields): Promise<Attribute> {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO attributes (user_id, name, data_type, options, featured, unit, backlog) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [
      userId,
      fields.name,
      fields.dataType,
      storedOptions(fields),
      fields.featured,
      fields.unit || null,
      fields.backlog,
    ]
  );
  return {
    id: result.insertId,
    ...fields,
    options: fields.dataType === "list" ? fields.options : [],
    categoryIds: [],
  };
}

export async function updateAttribute(
  userId: number,
  id: number,
  fields: AttributeFields
): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE attributes SET name = ?, data_type = ?, options = ?, featured = ?, unit = ?, backlog = ? WHERE id = ? AND user_id = ?",
    [
      fields.name,
      fields.dataType,
      storedOptions(fields),
      fields.featured,
      fields.unit || null,
      fields.backlog,
      id,
      userId,
    ]
  );
  return result;
}

export async function deleteAttribute(userId: number, id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM attributes WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return result;
}
