import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { AuthUser } from "shared";
import { createSession, deleteSession, getUserBySession } from "./models/user.model.js";
import { HttpError } from "./validation.js";

const SESSION_COOKIE = "sid";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const KEY_LENGTH = 64;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("base64")}$${key.toString("base64")}`;
}

let dummyHash: Promise<string> | undefined;

// With no stored hash (unknown user) it still spends the same time, so response timing doesn't reveal which usernames exist.
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const [salt, key] = (stored ?? (await (dummyHash ??= hashPassword("unknown-user")))).split("$");
  if (!salt || !key) return false;
  const expected = Buffer.from(key, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"));
  return stored !== null && expected.length === actual.length && timingSafeEqual(expected, actual);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readSessionToken(req: Request): string | null {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=") || null;
  }
  return null;
}

const cookieAttributes = () =>
  `Path=/; HttpOnly; SameSite=Lax${process.env.COOKIE_SECURE === "true" ? "; Secure" : ""}`;

function setSessionCookie(res: Response, token: string, maxAgeSeconds: number) {
  res.append(
    "Set-Cookie",
    `${SESSION_COOKIE}=${token}; ${cookieAttributes()}; Max-Age=${maxAgeSeconds}`
  );
}

export async function startSession(res: Response, userId: number) {
  const token = randomBytes(32).toString("base64url");
  await createSession(userId, hashToken(token), SESSION_TTL_SECONDS);
  setSessionCookie(res, token, SESSION_TTL_SECONDS);
}

export async function endSession(req: Request, res: Response) {
  const token = readSessionToken(req);
  if (token) await deleteSession(hashToken(token));
  setSessionCookie(res, "", 0);
}

export async function currentUser(req: Request): Promise<AuthUser | null> {
  const token = readSessionToken(req);
  return token ? getUserBySession(hashToken(token)) : null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await currentUser(req);
  if (!user) throw new HttpError(401, "UNAUTHENTICATED", "Sign in to continue.");
  res.locals.user = user;
  next();
}

const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; resetAt: number }>();

export const loginThrottle = {
  assertOpen(req: Request) {
    const key = req.ip ?? "";
    const entry = failures.get(key);
    if (entry && entry.resetAt <= Date.now()) failures.delete(key);
    else if (entry && entry.count >= MAX_FAILURES) {
      throw new HttpError(429, "TOO_MANY_ATTEMPTS", "Too many failed attempts. Try again later.");
    }
  },
  recordFailure(req: Request) {
    const key = req.ip ?? "";
    const entry = failures.get(key);
    if (entry) entry.count += 1;
    else failures.set(key, { count: 1, resetAt: Date.now() + FAILURE_WINDOW_MS });
  },
  reset(req: Request) {
    failures.delete(req.ip ?? "");
  },
};
