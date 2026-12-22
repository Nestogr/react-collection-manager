import { pool } from "../db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { Category } from "shared";

function mapCategory(row: RowDataPacket): Category {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
  };
}

export async function getCategories(userId: number): Promise<Category[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM categories WHERE user_id = ? ORDER BY name",
    [userId]
  );
  return rows.map(mapCategory);
}

export async function getCategoryById(userId: number, id: number): Promise<Category | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM categories WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return rows[0] ? mapCategory(rows[0]) : null;
}

export async function createCategory(
  userId: number,
  name: string,
  description: string | null
): Promise<Category> {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO categories (user_id, name, description) VALUES (?, ?, ?)",
    [userId, name, description]
  );
  return { id: result.insertId, name, description };
}

export async function updateCategory(
  userId: number,
  id: number,
  name: string,
  description: string | null
): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE categories SET name = ?, description = ? WHERE id = ? AND user_id = ?",
    [name, description, id, userId]
  );
  return result;
}

export async function deleteCategory(userId: number, id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM categories WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return result;
}
