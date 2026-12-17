import { pool } from "../db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { Attribute, AttributeDataType } from "shared";

export interface AttributeFields {
  name: string;
  dataType: AttributeDataType;
  options: string[];
  featured: boolean;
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
  };
}

function storedOptions(fields: AttributeFields): string | null {
  return fields.dataType === "list" ? JSON.stringify(fields.options) : null;
}

export async function getAttributes(): Promise<Attribute[]> {
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM attributes ORDER BY name");
  return rows.map(mapAttribute);
}

export async function getAttributeById(id: number): Promise<Attribute | null> {
  const [rows] = await pool.query<RowDataPacket[]>("SELECT * FROM attributes WHERE id = ?", [id]);
  return rows[0] ? mapAttribute(rows[0]) : null;
}

export async function createAttribute(fields: AttributeFields): Promise<Attribute> {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO attributes (name, data_type, options, featured) VALUES (?, ?, ?, ?)",
    [fields.name, fields.dataType, storedOptions(fields), fields.featured]
  );
  return {
    id: result.insertId,
    ...fields,
    options: fields.dataType === "list" ? fields.options : [],
  };
}

export async function updateAttribute(
  id: number,
  fields: AttributeFields
): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE attributes SET name = ?, data_type = ?, options = ?, featured = ? WHERE id = ?",
    [fields.name, fields.dataType, storedOptions(fields), fields.featured, id]
  );
  return result;
}

export async function deleteAttribute(id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>("DELETE FROM attributes WHERE id = ?", [id]);
  return result;
}
