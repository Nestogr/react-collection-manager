import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { AuthUser } from "shared";
import { pool } from "../db.js";

export interface UserCredentials extends AuthUser {
  passwordHash: string;
}

function mapUser(row: RowDataPacket): AuthUser {
  return { id: row.id, username: row.username };
}

export async function hasUsers(): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>("SELECT EXISTS(SELECT 1 FROM users) AS found");
  return Boolean(rows[0]?.found);
}

export async function createFirstUser(
  username: string,
  passwordHash: string
): Promise<AuthUser | null> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO users (username, password_hash)
     SELECT ?, ? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM users)`,
    [username, passwordHash]
  );
  return result.affectedRows === 0 ? null : { id: result.insertId, username };
}

export async function getCredentials(username: string): Promise<UserCredentials | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, username, password_hash FROM users WHERE username = ?",
    [username]
  );
  const row = rows[0];
  return row ? { ...mapUser(row), passwordHash: row.password_hash } : null;
}

export async function createSession(userId: number, tokenHash: string, ttlSeconds: number) {
  await pool.query(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, NOW() + INTERVAL ? SECOND)",
    [tokenHash, userId, ttlSeconds]
  );
}

export async function getUserBySession(tokenHash: string): Promise<AuthUser | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT users.id, users.username FROM sessions
       JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > NOW()`,
    [tokenHash]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function deleteSession(tokenHash: string) {
  await pool.query("DELETE FROM sessions WHERE token_hash = ?", [tokenHash]);
}

export async function deleteExpiredSessions() {
  await pool.query("DELETE FROM sessions WHERE expires_at < NOW()");
}
