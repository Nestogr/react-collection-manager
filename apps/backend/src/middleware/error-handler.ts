import type { NextFunction, Request, Response } from "express";
import { isMissingReferenceError } from "../db.js";
import { discardUpload } from "../uploads.js";
import { HttpError } from "../validation.js";

function toHttpError(error: unknown): HttpError | null {
  if (error instanceof HttpError) return error;
  if (isMissingReferenceError(error)) {
    return new HttpError(
      400,
      "MISSING_REFERENCE",
      "The request points to a record that doesn't exist."
    );
  }
  const { status, type, message } = (error ?? {}) as {
    status?: unknown;
    type?: unknown;
    message?: unknown;
  };
  if (typeof status !== "number" || status < 400 || status >= 500) return null;
  if (type === "entity.parse.failed") {
    return new HttpError(status, "INVALID_JSON", "The request body isn't valid JSON.");
  }
  return new HttpError(status, "BAD_REQUEST", String(message));
}

export async function handleErrors(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) {
  await discardUpload(req);
  if (res.headersSent) return next(error);
  const httpError = toHttpError(error);
  if (httpError) {
    return res
      .status(httpError.status)
      .json({ error: httpError.message, code: httpError.code, params: httpError.params });
  }
  console.error(error);
  return res.status(500).json({ error: "Something went wrong. Try again.", code: "SERVER_ERROR" });
}
