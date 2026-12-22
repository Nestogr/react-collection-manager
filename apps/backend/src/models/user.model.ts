import type { ResultSetHeader, RowDataPacket } from "mysql2";
import type { AuthUser, ManagedUser, UserRole } from "shared";
import { OWNED_TABLES, pool, withTransaction } from "../db.js";

export interface UserCredentials extends AuthUser {
  passwordHash: string;
}

function mapUser(row: RowDataPacket): AuthUser {
  return { id: row.id, username: row.username, role: row.role };
}

export async function hasUsers(): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>("SELECT EXISTS(SELECT 1 FROM users) AS found");
  return Boolean(rows[0]?.found);
}

export async function createFirstUser(
  username: string,
  passwordHash: string
): Promise<AuthUser | null> {
  return withTransaction(async (connection) => {
    const [result] = await connection.query<ResultSetHeader>(
      `INSERT INTO users (username, password_hash, role)
       SELECT ?, ?, 'admin' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM users)`,
      [username, passwordHash]
    );
    if (result.affectedRows === 0) return null;
    for (const table of OWNED_TABLES) {
      await connection.query(`UPDATE ${table} SET user_id = ? WHERE user_id IS NULL`, [
        result.insertId,
      ]);
    }
    return { id: result.insertId, username, role: "admin" };
  });
}

function mapManagedUser(row: RowDataPacket): ManagedUser {
  return { ...mapUser(row), createdAt: new Date(row.created_at).toISOString() };
}

export async function getUsers(): Promise<ManagedUser[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, username, role, created_at FROM users ORDER BY username"
  );
  return rows.map(mapManagedUser);
}

export async function getUserById(id: number): Promise<ManagedUser | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, username, role, created_at FROM users WHERE id = ?",
    [id]
  );
  return rows[0] ? mapManagedUser(rows[0]) : null;
}

export async function createUser(
  username: string,
  passwordHash: string,
  role: UserRole
): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    "INSERT INTO users (username, password_hash, role) VALUES (?, ?, ?)",
    [username, passwordHash, role]
  );
  return result.insertId;
}

export async function updateUser(
  id: number,
  username: string,
  role: UserRole,
  passwordHash: string | null
): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>(
    "UPDATE users SET username = ?, role = ?, password_hash = COALESCE(?, password_hash) WHERE id = ?",
    [username, role, passwordHash, id]
  );
  return result;
}

export async function deleteUser(id: number): Promise<ResultSetHeader> {
  const [result] = await pool.query<ResultSetHeader>("DELETE FROM users WHERE id = ?", [id]);
  return result;
}

export async function deleteSessionsOfUser(userId: number) {
  await pool.query("DELETE FROM sessions WHERE user_id = ?", [userId]);
}

export async function getCredentials(username: string): Promise<UserCredentials | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, username, role, password_hash FROM users WHERE username = ?",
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
    `SELECT users.id, users.username, users.role FROM sessions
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
