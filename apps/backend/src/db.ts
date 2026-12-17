import mysql, { type Pool, type PoolConnection } from "mysql2/promise";
import { HttpError } from "./validation.js";
import dotenv from "dotenv";

dotenv.config();

export const pool: Pool = mysql.createPool({
  host: process.env.DB_HOST ?? "localhost",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER ?? "",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

export async function withTransaction<T>(
  work: (connection: PoolConnection) => Promise<T>
): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export function isDuplicateEntryError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "ER_DUP_ENTRY";
}

export function isMissingReferenceError(error: unknown): boolean {
  return (error as { code?: unknown } | null)?.code === "ER_NO_REFERENCED_ROW_2";
}

export async function orConflict<T>(write: Promise<T>, code: string, message: string): Promise<T> {
  try {
    return await write;
  } catch (error) {
    if (isDuplicateEntryError(error)) throw new HttpError(409, code, message);
    throw error;
  }
}
