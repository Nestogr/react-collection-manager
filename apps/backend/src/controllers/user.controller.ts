import type { Request, Response } from "express";
import { USER_ROLES, type ManagedUser } from "shared";
import { authUser, hashPassword } from "../auth.js";
import { orConflict } from "../db.js";
import { getItemImages } from "../models/item.model.js";
import {
  createUser,
  deleteSessionsOfUser,
  deleteUser,
  getUserById,
  getUsers,
  updateUser,
} from "../models/user.model.js";
import { removeUploadedImage } from "../uploads.js";
import {
  HttpError,
  notFound,
  readBody,
  readId,
  readNewPassword,
  readOneOf,
  readUsername,
} from "../validation.js";

const DUPLICATE_NAME = ["USER_NAME_TAKEN", "A user with this name already exists."] as const;

async function requireUser(id: number): Promise<ManagedUser> {
  const user = await getUserById(id);
  if (!user) throw notFound("user");
  return user;
}

export class UserController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getUsers());
  }

  static async create(req: Request, res: Response) {
    const body = readBody(req.body);
    const username = readUsername(body.username);
    const password = readNewPassword(body.password);
    const role = readOneOf(body.role, USER_ROLES, "role");
    const id = await orConflict(
      createUser(username, await hashPassword(password), role),
      ...DUPLICATE_NAME
    );
    return res.status(201).json(await requireUser(id));
  }

  static async update(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    const body = readBody(req.body);
    const username = readUsername(body.username);
    const role = readOneOf(body.role, USER_ROLES, "role");
    const me = authUser(res);
    const isSelf = id === me.id;
    if (isSelf && role !== me.role) {
      throw new HttpError(409, "OWN_ROLE_LOCKED", "You can't change your own role.");
    }
    const passwordHash =
      body.password === undefined || body.password === ""
        ? null
        : await hashPassword(readNewPassword(body.password));
    const result = await orConflict(
      updateUser(id, username, role, passwordHash),
      ...DUPLICATE_NAME
    );
    if (result.affectedRows === 0) throw notFound("user");
    if (passwordHash && !isSelf) await deleteSessionsOfUser(id);
    return res.status(200).json(await requireUser(id));
  }

  static async destroy(req: Request, res: Response) {
    const id = readId(req.params.id, "id");
    if (id === authUser(res).id) {
      throw new HttpError(409, "OWN_ACCOUNT_LOCKED", "You can't delete your own account.");
    }
    const images = await getItemImages(id);
    const result = await deleteUser(id);
    if (result.affectedRows === 0) throw notFound("user");
    await Promise.all(images.map((image) => removeUploadedImage(image)));
    return res.status(204).json();
  }
}
