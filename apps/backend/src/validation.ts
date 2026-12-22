import {
  isValueOfType,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  type AttributeDataType,
} from "shared";

export type ErrorParams = Record<string, string | number>;

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly params: ErrorParams | undefined;

  constructor(status: number, code: string, message: string, params?: ErrorParams) {
    super(message);
    this.status = status;
    this.code = code;
    this.params = params;
  }
}

export class ValidationError extends HttpError {
  constructor(code: string, message: string, params?: ErrorParams) {
    super(400, code, message, params);
  }
}

const ENTITY_LABELS = {
  category: "Category",
  attribute: "Attribute",
  item: "Item",
  user: "User",
  report: "Report",
  categoryAttribute: "Category-Attribute relation",
} as const;

export function notFound(entity: keyof typeof ENTITY_LABELS): HttpError {
  return new HttpError(404, "NOT_FOUND", `${ENTITY_LABELS[entity]} not found`, { entity });
}

export function readBody(raw: unknown): Record<string, unknown> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ValidationError("BODY_NOT_OBJECT", "Send a JSON object in the request body.");
  }
  return raw as Record<string, unknown>;
}

export function readId(value: unknown, field: string): number {
  const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
    throw new ValidationError("INVALID_ID", `${field} must be a positive whole number.`, {
      field,
    });
  }
  return id;
}

export function readName(value: unknown, maxLength: number): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (name === "") {
    throw new ValidationError("NAME_REQUIRED", "name is required.");
  }
  if (name.length > maxLength) {
    throw new ValidationError(
      "NAME_TOO_LONG",
      `name can't be longer than ${maxLength} characters.`,
      { max: maxLength }
    );
  }
  return name;
}

export function readOptionalText(value: unknown, field: string, maxLength?: number): string | null {
  if (value === undefined || value === null) return null;
  const text = readText(value, field);
  if (maxLength !== undefined && text.length > maxLength) {
    throw new ValidationError(
      "TEXT_TOO_LONG",
      `${field} can't be longer than ${maxLength} characters.`,
      { field, max: maxLength }
    );
  }
  return text === "" ? null : text;
}

export function readText(value: unknown, field: string): string {
  if (typeof value !== "string") {
    throw new ValidationError("NOT_TEXT", `${field} must be text.`, { field });
  }
  return value.trim();
}

export function readOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    const options = allowed.join(", ");
    throw new ValidationError("NOT_ONE_OF", `${field} must be one of: ${options}.`, {
      field,
      options,
    });
  }
  return value as T;
}

export function readBoolean(value: unknown, field: string, fallback?: boolean): boolean {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== "boolean") {
    throw new ValidationError("NOT_BOOLEAN", `${field} must be true or false.`, { field });
  }
  return value;
}

const TYPE_ERRORS = {
  number: ["NOT_A_NUMBER", "must be a number."],
  date: ["NOT_A_DATE", "must be a date in YYYY-MM-DD format."],
  boolean: ["NOT_BOOLEAN", "must be true or false."],
  url: ["NOT_A_URL", "must be a link starting with http:// or https://."],
  list: ["NOT_AN_OPTION", "must be one of the listed options."],
} as const;

export function checkValueType(
  value: string,
  dataType: AttributeDataType,
  field: string,
  options: readonly string[] = []
): void {
  if (dataType === "text" || isValueOfType(value, dataType, options)) return;
  const [code, requirement] = TYPE_ERRORS[dataType];
  throw new ValidationError(code, `${field} ${requirement}`, { field });
}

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

export const readUsername = (value: unknown) =>
  readBounded(
    typeof value === "string" ? value.trim() : value,
    "username",
    USERNAME_MIN_LENGTH,
    USERNAME_MAX_LENGTH,
    "USERNAME_LENGTH"
  );

export const readNewPassword = (value: unknown) =>
  readBounded(value, "password", PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH, "PASSWORD_LENGTH");
