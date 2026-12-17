import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { copyFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import { MAX_ITEM_IMAGES } from "shared";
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
  limits: { fileSize: MAX_IMAGE_BYTES, files: MAX_ITEM_IMAGES },
  fileFilter: (_req, file, done) => {
    if (file.mimetype in IMAGE_EXTENSIONS) done(null, true);
    else done(new UnsupportedImageError());
  },
}).array("images", MAX_ITEM_IMAGES);

export function acceptImages(req: Request, res: Response, next: NextFunction) {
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
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_COUNT") {
      return next(
        new HttpError(400, "IMAGE_TOO_MANY", `An item can have up to ${MAX_ITEM_IMAGES} images.`, {
          max: MAX_ITEM_IMAGES,
        })
      );
    }
    if (error instanceof multer.MulterError) {
      return next(
        new HttpError(400, "IMAGE_FIELD_INVALID", "Send the images in the images field.")
      );
    }
    return next(error);
  });
}

export function uploadedImagePath(file: Express.Multer.File): string {
  return `${UPLOADS_ROUTE}/${file.filename}`;
}

export function isUploadedPath(imagePath: string): boolean {
  return imagePath.startsWith(`${UPLOADS_ROUTE}/`);
}

export function uploadedFiles(req: Request): Express.Multer.File[] {
  return Array.isArray(req.files) ? req.files : [];
}

export async function removeUploadedImage(imagePath: string | null | undefined): Promise<void> {
  if (!imagePath || !isUploadedPath(imagePath)) return;
  await rm(path.join(UPLOADS_DIR, path.basename(imagePath)), { force: true }).catch(() => {});
}

export async function copyUploadedImage(imagePath: string): Promise<string> {
  if (!isUploadedPath(imagePath)) return imagePath;
  const source = path.basename(imagePath);
  const copy = `${randomUUID()}${path.extname(source)}`;
  await copyFile(path.join(UPLOADS_DIR, source), path.join(UPLOADS_DIR, copy));
  return `${UPLOADS_ROUTE}/${copy}`;
}

export async function discardUpload(req: Request): Promise<void> {
  await Promise.all(
    uploadedFiles(req).map((file) => rm(file.path, { force: true }).catch(() => {}))
  );
}
