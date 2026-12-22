import type { Request, Response } from "express";
import {
  MAX_REPORT_FILTER_VALUE_LENGTH,
  MAX_REPORT_FILTERS,
  measureAccepts,
  operatorsFor,
  REPORT_MEASURES,
  type Attribute,
  type AttributeFilter,
  type ReportInput,
  type ReportMeasure,
} from "shared";
import { authUser } from "../auth.js";
import { orConflict } from "../db.js";
import { getAttributes } from "../models/attribute.model.js";
import { getCategoryById } from "../models/category.model.js";
import { createReport, deleteReport, getReports, updateReport } from "../models/report.model.js";
import {
  checkValueType,
  notFound,
  readBody,
  readBoolean,
  readId,
  readName,
  readOneOf,
  readOptionalText,
  ValidationError,
} from "../validation.js";

const DUPLICATE_NAME = ["REPORT_NAME_TAKEN", "A report with this name already exists."] as const;

function findAttribute(attributes: Attribute[], value: unknown): Attribute {
  const id = readId(value, "attributeId");
  const attribute = attributes.find((entry) => entry.id === id);
  if (!attribute) {
    throw new ValidationError("UNKNOWN_ATTRIBUTE", "That attribute doesn't exist.");
  }
  return attribute;
}

function readMeasuredAttribute(
  attributes: Attribute[],
  measure: ReportMeasure,
  value: unknown
): number | null {
  if (measure === "count") return null;
  const { id, dataType } = findAttribute(attributes, value);
  if (!measureAccepts(measure, dataType)) {
    throw new ValidationError(
      "REPORT_ATTRIBUTE_TYPE",
      "That calculation doesn't work with this type of attribute."
    );
  }
  return id;
}

function readFilters(attributes: Attribute[], value: unknown): AttributeFilter[] {
  if (!Array.isArray(value) || value.length > MAX_REPORT_FILTERS) {
    throw new ValidationError(
      "INVALID_PAYLOAD",
      `filters must be a list of at most ${MAX_REPORT_FILTERS} conditions.`
    );
  }
  return value.flatMap((entry) => {
    const filter = readBody(entry);
    const text = readOptionalText(filter.value, "value", MAX_REPORT_FILTER_VALUE_LENGTH) ?? "";
    const { id, name, dataType, options } = findAttribute(attributes, filter.attributeId);
    const operator = readOneOf(filter.operator, operatorsFor(dataType), "operator");
    // Text and links are searched by fragments, which needn't be valid values themselves.
    if (text === "") return [];
    if (operator !== "contains") checkValueType(text, dataType, name, options);
    return { attributeId: id, operator, value: text };
  });
}

async function readReportInput(userId: number, raw: unknown): Promise<ReportInput> {
  const body = readBody(raw);
  const name = readName(body.name, 100);
  const measure = readOneOf(body.measure, REPORT_MEASURES, "measure");
  const categoryId = body.categoryId === null ? null : readId(body.categoryId, "categoryId");
  if (categoryId !== null && !(await getCategoryById(userId, categoryId))) {
    throw new ValidationError("UNKNOWN_CATEGORY", "That category doesn't exist.");
  }
  const attributes = await getAttributes(userId);
  return {
    name,
    measure,
    attributeId: readMeasuredAttribute(attributes, measure, body.attributeId),
    categoryId,
    favoritesOnly: readBoolean(body.favoritesOnly, "favoritesOnly", false),
    filters: readFilters(attributes, body.filters),
    showOnHome: readBoolean(body.showOnHome, "showOnHome", false),
  };
}

export class ReportController {
  static async list(req: Request, res: Response) {
    return res.status(200).json(await getReports(authUser(res).id));
  }

  static async create(req: Request, res: Response) {
    const userId = authUser(res).id;
    const input = await readReportInput(userId, req.body);
    const report = await orConflict(createReport(userId, input), ...DUPLICATE_NAME);
    return res.status(201).json(report);
  }

  static async update(req: Request, res: Response) {
    const userId = authUser(res).id;
    const id = readId(req.params.id, "id");
    const input = await readReportInput(userId, req.body);
    const result = await orConflict(updateReport(userId, id, input), ...DUPLICATE_NAME);
    if (result.affectedRows === 0) throw notFound("report");
    return res.status(200).json({ id, ...input });
  }

  static async destroy(req: Request, res: Response) {
    const result = await deleteReport(authUser(res).id, readId(req.params.id, "id"));
    if (result.affectedRows === 0) throw notFound("report");
    return res.status(204).json();
  }
}
