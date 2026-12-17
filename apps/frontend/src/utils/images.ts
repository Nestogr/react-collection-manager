const API_ORIGIN = new URL(import.meta.env.VITE_API_URL).origin;

export const UPLOADS_PREFIX = "/uploads/";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export function isUploadedImage(image: string): boolean {
  return image.startsWith(UPLOADS_PREFIX);
}

export function resolveImageUrl(image: string): string {
  return isUploadedImage(image) ? `${API_ORIGIN}${image}` : image;
}

export function isHttpLink(text: string): boolean {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
