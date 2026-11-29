import type { AttributeDataType } from "shared";

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class ValidationError extends HttpError {
  constructor(message: string) {
    super(400, message);
  }
}

export function notFound(entity: string): HttpError {
  return new HttpError(404, `${entity} not found`);
}

export function readBody(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ValidationError("Send a JSON object in the request body.");
  }
  return raw as Record<string, unknown>;
}

export function readId(value: unknown, field: string): number {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
    throw new ValidationError(`${field} must be a positive whole number.`);
  }
  return id;
}

export function readName(value: unknown, maxLength: number): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (name === "") {
    throw new ValidationError("name is required.");
  }
  if (name.length > maxLength) {
    throw new ValidationError(`name can't be longer than ${maxLength} characters.`);
  }
  return name;
}

export function readOptionalText(value: unknown, field: string, maxLength?: number): string | null {
  if (value === undefined || value === null) return null;
  const text = readText(value, field);
  if (maxLength !== undefined && text.length > maxLength) {
    throw new ValidationError(`${field} can't be longer than ${maxLength} characters.`);
  }
  return text === "" ? null : text;
}

export function readText(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new ValidationError(`${field} must be text.`);
  }
  return value.trim();
}

export function readOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new ValidationError(`${field} must be one of: ${allowed.join(", ")}.`);
  }
  return value as T;
}

export function readBoolean(value: unknown, field: string, fallback?: boolean): boolean {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== "boolean") {
    throw new ValidationError(`${field} must be true or false.`);
  }
  return value;
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function checkValueType(value: string, dataType: AttributeDataType, field: string): void {
  if (dataType === "number" && (value === "" || !Number.isFinite(Number(value)))) {
    throw new ValidationError(`${field} must be a number.`);
  }
  if (dataType === "date" && !isIsoDate(value)) {
    throw new ValidationError(`${field} must be a date in YYYY-MM-DD format.`);
  }
}
