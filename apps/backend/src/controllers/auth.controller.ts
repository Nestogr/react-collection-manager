import type { Request, Response } from "express";
import type { AuthStatus } from "shared";
import {
  currentUser,
  endSession,
  hashPassword,
  loginThrottle,
  startSession,
  verifyPassword,
} from "../auth.js";
import { createFirstUser, getCredentials, hasUsers } from "../models/user.model.js";
import { HttpError, readBody, readNewPassword, readUsername } from "../validation.js";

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
    loginThrottle.attempt(req);
    const body = readBody(req.body);
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const credentials = username ? await getCredentials(username) : null;
    const valid = await verifyPassword(password, credentials?.passwordHash ?? null);
    if (!credentials || !valid) {
      throw new HttpError(401, "INVALID_CREDENTIALS", "Wrong username or password.");
    }
    loginThrottle.reset(req);
    await startSession(res, credentials.id);
    return res
      .status(200)
      .json({ id: credentials.id, username: credentials.username, role: credentials.role });
  }

  static async logout(req: Request, res: Response) {
    await endSession(req, res);
    return res.status(204).json();
  }
}
