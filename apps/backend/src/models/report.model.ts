import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { Report, ReportDefinition, ReportInput } from "shared";
import { pool } from "../db.js";

function mapReport(row: RowDataPacket): Report {
  const stored = JSON.parse(row.definition) as ReportDefinition & { showOnHome?: boolean };
  return { id: row.id, name: row.name, ...stored, showOnHome: stored.showOnHome ?? false };
}

export async function getReports(userId: number): Promise<Report[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM reports WHERE user_id = ? ORDER BY name",
    [userId]
  );
  return rows.map(mapReport);
}

export async function createReport(userId: number, input: ReportInput): Promise<Report> {
  const { name, ...definition } = input;
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO reports (user_id, name, definition) VALUES (?, ?, ?)",
    [userId, name, JSON.stringify(definition)]
  );
  return { id: result.insertId, ...input };
}

export async function updateReport(
  userId: number,
  id: number,
  input: ReportInput
): Promise<ResultSetHeader> {
  const { name, ...definition } = input;
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE reports SET name = ?, definition = ? WHERE id = ? AND user_id = ?",
    [name, JSON.stringify(definition), id, userId]
  );
  return result;
}

export async function deleteReport(userId: number, id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "DELETE FROM reports WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return result;
}
