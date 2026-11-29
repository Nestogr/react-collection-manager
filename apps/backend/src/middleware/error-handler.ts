import type { NextFunction, Request, Response } from "express";
import { isMissingReferenceError } from "../db.js";
import { discardUpload } from "../uploads.js";
import { HttpError } from "../validation.js";

function clientError(error: unknown): { status: number; message: string } | null {
  if (error instanceof HttpError) return { status: error.status, message: error.message };
  if (isMissingReferenceError(error)) {
    return { status: 400, message: "The request points to a record that doesn't exist." };
  }
  const { status, type, message } = (error ?? {}) as {
    status?: unknown;
    type?: unknown;
    message?: unknown;
  };
  if (typeof status !== "number" || status < 400 || status >= 500) return null;
  return {
    status,
    message:
      type === "entity.parse.failed" ? "The request body isn't valid JSON." : String(message),
  };
}

export async function handleErrors(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) {
  await discardUpload(req);
  if (res.headersSent) return next(error);
  const client = clientError(error);
  if (client) {
    return res.status(client.status).json({ error: client.message });
  }
  console.error(error);
  return res.status(500).json({ error: "Something went wrong. Try again." });
}
