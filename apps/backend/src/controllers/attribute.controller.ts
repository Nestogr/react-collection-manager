import type { Request, Response } from "express";
import {
  ATTRIBUTE_DATA_TYPES,
  MAX_ATTRIBUTE_OPTIONS,
  MAX_ATTRIBUTE_UNIT_LENGTH,
  type Attribute,
} from "shared";
import { authUser } from "../auth.js";
import { orConflict } from "../db.js";
import {
  type AttributeFields,
  createAttribute,
  deleteAttribute,
  getAttributeById,
  getAttributes,
  updateAttribute,
} from "../models/attribute.model.js";
import {
  deleteValues,
  getHiddenValuesByAttribute,
  getValuesByAttribute,
} from "../models/item-attribute-value.model.js";
import {
  checkValueType,
  HttpError,
  notFound,
  readBody,
  readBoolean,
  readId,
  readName,
  readOneOf,
  readOptionalText,
  ValidationError,
} from "../validation.js";

const DUPLICATE_NAME = [
  "ATTRIBUTE_NAME_TAKEN",
  "An attribute with this name already exists.",
] as const;

function readOptions(value: unknown): string[] {
  if (!Array.isArray(value)) {
    throw new ValidationError("OPTIONS_NOT_LIST", "options must be a list of texts.");
  }
  const options: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") {
      throw new ValidationError("OPTIONS_NOT_LIST", "options must be a list of texts.");
    }
    const option = entry.trim();
    if (option === "") continue;
    if (option.length > 100) {
      throw new ValidationError(
        "OPTION_TOO_LONG",
        "An option can't be longer than 100 characters.",
        {
          max: 100,
        }
      );
    }
    if (options.some((other) => other.toLocaleLowerCase() === option.toLocaleLowerCase())) {
      throw new ValidationError("OPTION_REPEATED", `The option "${option}" is repeated.`, {
        option,
      });
    }
    options.push(option);
  }
  if (options.length > MAX_ATTRIBUTE_OPTIONS) {
    throw new ValidationError(
      "TOO_MANY_OPTIONS",
      `Use ${MAX_ATTRIBUTE_OPTIONS} options or fewer.`,
      {
        max: MAX_ATTRIBUTE_OPTIONS,
      }
    );
  }
  return options;
}

function readAttributeInput(raw: unknown): AttributeFields {
  const body = readBody(raw);
  const dataType = readOneOf(body.dataType, ATTRIBUTE_DATA_TYPES, "dataType");
  const options = dataType === "list" ? readOptions(body.options ?? []) : [];
  if (dataType === "list" && options.length === 0) {
    throw new ValidationError("OPTIONS_REQUIRED", "Add at least one option to the list.");
  }
  return {
    name: readName(body.name, 100),
    dataType,
    options,
    featured: readBoolean(body.featured, "featured", false),
    unit:
      dataType === "number"
        ? (readOptionalText(body.unit, "unit", MAX_ATTRIBUTE_UNIT_LENGTH) ?? "")
        : "",
    backlog: dataType === "boolean" && readBoolean(body.backlog, "backlog", false),
  };
}

function fits(value: string, input: AttributeFields): boolean {
  try {
    checkValueType(value, input.dataType, input.name, input.options);
    return true;
  } catch {
    return false;
  }
}

async function checkStoredValuesFit(
  id: number,
  previous: Attribute,
  input: AttributeFields
): Promise<void> {
  const unchanged =
    previous.dataType === input.dataType &&
    previous.options.join("\n") === input.options.join("\n");
  if (unchanged) return;
  const misfits = (await getValuesByAttribute(id)).filter((value) => !fits(value, input));
  if (misfits.length > 0) {
    throw new HttpError(
      409,
      "ATTRIBUTE_VALUES_CONFLICT",
      `${misfits.length} saved values don't fit the new type or options.`,
      { count: misfits.length }
    );
  }
}

export class AttributeController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getAttributes(authUser(res).id));
  }

  static async create(req: Request, res: Response) {
    const input = readAttributeInput(req.body);
    const attribute = await orConflict(createAttribute(authUser(res).id, input), ...DUPLICATE_NAME);
    return res.status(201).json(attribute);
  }

  static async update(req: Request, res: Response) {
    const userId = authUser(res).id;
    const id = readId(req.params.id, "id");
    const input = readAttributeInput(req.body);
    const previous = await getAttributeById(userId, id);
    if (!previous) throw notFound("attribute");
    await checkStoredValuesFit(id, previous, input);
    const result = await orConflict(updateAttribute(userId, id, input), ...DUPLICATE_NAME);
    if (result.affectedRows === 0) throw notFound("attribute");
    // Hidden values can't be seen to be corrected, and would come back invalid if reassigned.
    const stale = (await getHiddenValuesByAttribute(id)).filter(
      ({ value }) => value !== "" && !fits(value, input)
    );
    await deleteValues(stale.map((entry) => entry.id));
    return res.status(200).json({ id, ...input, categoryIds: previous.categoryIds });
  }

  static async destroy(req: Request, res: Response) {
    const result = await deleteAttribute(authUser(res).id, readId(req.params.id, "id"));
    if (result.affectedRows === 0) throw notFound("attribute");
    return res.status(204).json();
  }
}
