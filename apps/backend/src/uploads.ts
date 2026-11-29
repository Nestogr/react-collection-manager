import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { HttpError } from "./validation.js";

export const UPLOADS_ROUTE = "/uploads";
export const UPLOADS_DIR = fileURLToPath(new URL("../uploads", import.meta.url));

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

mkdirSync(UPLOADS_DIR, { recursive: true });

class UnsupportedImageError extends Error {}

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, done) => done(null, `${randomUUID()}${IMAGE_EXTENSIONS[file.mimetype]}`),
  }),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, done) => {
    if (file.mimetype in IMAGE_EXTENSIONS) done(null, true);
    else done(new UnsupportedImageError());
  },
}).single("image");

export function acceptImage(req: Request, res: Response, next: NextFunction) {
  imageUpload(req, res, (error: unknown) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return next(
        new HttpError(413, "IMAGE_TOO_LARGE", "The image is larger than 5 MB.", { maxMb: 5 })
      );
    }
    if (error instanceof UnsupportedImageError) {
      return next(
        new HttpError(415, "IMAGE_TYPE_UNSUPPORTED", "Use a JPG, PNG, WebP or GIF image.")
      );
    }
    if (error instanceof multer.MulterError) {
      return next(
        new HttpError(400, "IMAGE_FIELD_INVALID", "Send a single image in the image field.")
      );
    }
    return next(error);
  });
}

export function uploadedImagePath(file: Express.Multer.File): string {
  return `${UPLOADS_ROUTE}/${file.filename}`;
}

export async function removeUploadedImage(imagePath: string | null | undefined): Promise<void> {
  if (!imagePath?.startsWith(`${UPLOADS_ROUTE}/`)) return;
  await rm(path.join(UPLOADS_DIR, path.basename(imagePath)), { force: true }).catch(() => {});
}

export async function discardUpload(req: Request): Promise<void> {
  if (req.file) await rm(req.file.path, { force: true }).catch(() => {});
}
