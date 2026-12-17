import type { Request, Response } from "express";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  type AuthStatus,
} from "shared";
import {
  currentUser,
  endSession,
  hashPassword,
  loginThrottle,
  startSession,
  verifyPassword,
} from "../auth.js";
import { createFirstUser, getCredentials, hasUsers } from "../models/user.model.js";
import { HttpError, readBody, ValidationError } from "../validation.js";

function readBounded(value: unknown, what: string, min: number, max: number, code: string) {
  const text = typeof value === "string" ? value : "";
  if (text.length < min || text.length > max) {
    throw new ValidationError(code, `The ${what} must have ${min} to ${max} characters.`, {
      min,
      max,
    });
  }
  return text;
}

const readUsername = (value: unknown) =>
  readBounded(
    typeof value === "string" ? value.trim() : value,
    "username",
    USERNAME_MIN_LENGTH,
    USERNAME_MAX_LENGTH,
    "USERNAME_LENGTH"
  );

const readNewPassword = (value: unknown) =>
  readBounded(value, "password", PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, "PASSWORD_LENGTH");

export class AuthController {
  static async status(req: Request, res: Response) {
    const user = await currentUser(req);
    const status: AuthStatus = {
      user,
      setupRequired: user === null && !(await hasUsers()),
    };
    return res.status(200).json(status);
  }

  static async setup(req: Request, res: Response) {
    const body = readBody(req.body);
    const username = readUsername(body.username);
    const password = readNewPassword(body.password);
    const user = await createFirstUser(username, await hashPassword(password));
    if (!user) {
      throw new HttpError(409, "SETUP_ALREADY_DONE", "The administrator already exists.");
    }
    await startSession(res, user.id);
    return res.status(201).json(user);
  }

  static async login(req: Request, res: Response) {
    loginThrottle.assertOpen(req);
    const body = readBody(req.body);
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const credentials = username ? await getCredentials(username) : null;
    const valid = await verifyPassword(password, credentials?.passwordHash ?? null);
    if (!credentials || !valid) {
      loginThrottle.recordFailure(req);
      throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong username or password.");
    }
    loginThrottle.reset(req);
    await startSession(res, credentials.id);
    return res.status(200).json({ id: credentials.id, username: credentials.username });
  }

  static async logout(req: Request, res: Response) {
    await endSession(req, res);
    return res.status(204).json();
  }
}
