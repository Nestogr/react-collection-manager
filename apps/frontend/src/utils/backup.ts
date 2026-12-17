import { ATTRIBUTE_DATA_TYPES, MAX_ITEM_IMAGES, type Attribute } from "shared";
import { createAttribute } from "../services/attribute.service";
import {
  assignCategoryAttribute,
  getCategoryAttributes,
} from "../services/category-attribute.service";
import { createCategory } from "../services/category.service";
import { loadSnapshot, type Snapshot } from "../services/collection.service";
import { createItem } from "../services/item.service";
import { isHttpLink, resolveImageUrl } from "./images";

interface BackupAttribute {
  name: string;
  dataType: Attribute["dataType"];
  options: string[];
  featured: boolean;
}

interface BackupCategory {
  name: string;
  description: string | null;
  attributes: { name: string; required: boolean }[];
}

interface BackupItem {
  name: string;
  category: string;
  description: string | null;
  favorite: boolean;
  images: string[];
  values: Record<string, string>;
}

export interface Backup {
  version: 1;
  attributes: BackupAttribute[];
  categories: BackupCategory[];
  items: BackupItem[];
}

export interface ImportSummary {
  attributes: number;
  categories: number;
  items: number;
  skipped: number;
  failed: number;
}

export async function buildBackup({ items, categories, attributes }: Snapshot): Promise<Backup> {
  const attributeNames = new Map(attributes.map((attribute) => [attribute.id, attribute.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const assignments = await Promise.all(
    categories.map(async (category) => ({
      category,
      fields: await getCategoryAttributes(category.id),
    }))
  );
  return {
    version: 1,
    attributes: attributes.map(({ name, dataType, options, featured }) => ({
      name,
      dataType,
      options,
      featured,
    })),
    categories: assignments.map(({ category, fields }) => ({
      name: category.name,
      description: category.description,
      attributes: fields.map((field) => ({ name: field.attributeName, required: field.required })),
    })),
    items: items.map((item) => ({
      name: item.name,
      category: categoryNames.get(item.categoryId) ?? "",
      description: item.description,
      favorite: item.favorite,
      images: item.images.map(resolveImageUrl),
      values: Object.fromEntries(
        item.values.flatMap((entry) => {
          const name = attributeNames.get(entry.attributeId);
          return name ? [[name, entry.value]] : [];
        })
      ),
    })),
  };
}

function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function buildCsv({ items, categories, attributes }: Snapshot, labels: string[]): string {
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const header = [...labels, ...attributes.map((attribute) => attribute.name)];
  const rows = items.map((item) => {
    const values = new Map(item.values.map((entry) => [entry.attributeId, entry.value]));
    return [
      item.name,
      categoryNames.get(item.categoryId) ?? "",
      item.description ?? "",
      item.favorite ? "true" : "false",
      item.images.map(resolveImageUrl).join(" "),
      ...attributes.map((attribute) => values.get(attribute.id) ?? ""),
    ];
  });
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

export function downloadFile(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseBackup(raw: string): Backup | null {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(data) || data.version !== 1) return null;
  if (
    !Array.isArray(data.attributes) ||
    !Array.isArray(data.categories) ||
    !Array.isArray(data.items)
  ) {
    return null;
  }

  const attributes: BackupAttribute[] = [];
  for (const entry of data.attributes) {
    if (!isRecord(entry)) continue;
    const dataType = ATTRIBUTE_DATA_TYPES.find((type) => type === entry.dataType);
    const name = text(entry.name);
    if (!name || !dataType) continue;
    attributes.push({
      name,
      dataType,
      options: Array.isArray(entry.options) ? entry.options.map(text).filter(Boolean) : [],
      featured: entry.featured === true,
    });
  }

  const categories: BackupCategory[] = [];
  for (const entry of data.categories) {
    if (!isRecord(entry) || !text(entry.name)) continue;
    categories.push({
      name: text(entry.name),
      description: text(entry.description) || null,
      attributes: (Array.isArray(entry.attributes) ? entry.attributes : []).flatMap((field) =>
        isRecord(field) && text(field.name)
          ? [{ name: text(field.name), required: field.required === true }]
          : []
      ),
    });
  }

  const items: BackupItem[] = [];
  for (const entry of data.items) {
    if (!isRecord(entry) || !text(entry.name) || !text(entry.category)) continue;
    items.push({
      name: text(entry.name),
      category: text(entry.category),
      description: text(entry.description) || null,
      favorite: entry.favorite === true,
      images: (Array.isArray(entry.images) ? entry.images : []).map(text).filter(isHttpLink),
      values: isRecord(entry.values)
        ? Object.fromEntries(
            Object.entries(entry.values).flatMap(([name, value]) =>
              typeof value === "string" && value !== "" ? [[name, value]] : []
            )
          )
        : {},
    });
  }
  return { version: 1, attributes, categories, items };
}

const CSV_FIXED_COLUMNS = 5;

function parseCsv(raw: string): string[][] {
  const firstLine = raw.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = firstLine.includes(",") || !firstLine.includes(";") ? "," : ";";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < raw.length; index++) {
    const char = raw[index]!;
    if (quoted) {
      if (char === '"' && raw[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && raw[index + 1] === "\n") index++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function readCsvCell(value: string | undefined): string {
  return (value ?? "").replace(/^'(?=[=+\-@\t\r])/, "").trim();
}

function parseCsvBackup(raw: string): Backup | null {
  const rows = parseCsv(raw.replace(/^\uFEFF/, "")).filter((row) =>
    row.some((cell) => cell.trim() !== "")
  );
  const [header, ...body] = rows;
  if (!header || header.length < CSV_FIXED_COLUMNS || body.length === 0) return null;

  const attributeNames = header.slice(CSV_FIXED_COLUMNS).map((name) => name.trim());
  const categories = new Map<string, Set<string>>();
  const items: BackupItem[] = [];
  for (const row of body) {
    const name = readCsvCell(row[0]);
    const category = readCsvCell(row[1]);
    if (!name || !category) continue;
    const values: Record<string, string> = {};
    attributeNames.forEach((attributeName, position) => {
      const value = readCsvCell(row[CSV_FIXED_COLUMNS + position]);
      if (attributeName && value) values[attributeName] = value;
    });
    const used = categories.get(category) ?? new Set<string>();
    for (const attributeName of Object.keys(values)) used.add(attributeName);
    categories.set(category, used);
    items.push({
      name,
      category,
      description: readCsvCell(row[2]) || null,
      favorite: readCsvCell(row[3]).toLowerCase() === "true",
      images: readCsvCell(row[4]).split(/\s+/).filter(isHttpLink),
      values,
    });
  }
  if (items.length === 0) return null;

  return {
    version: 1,
    attributes: [...new Set(attributeNames.filter(Boolean))].map((name) => ({
      name,
      dataType: "text",
      options: [],
      featured: false,
    })),
    categories: [...categories].map(([name, used]) => ({
      name,
      description: null,
      attributes: [...used].map((attributeName) => ({ name: attributeName, required: false })),
    })),
    items,
  };
}

export function parseImportFile(raw: string): Backup | null {
  return raw.trimStart().startsWith("{") ? parseBackup(raw) : parseCsvBackup(raw);
}

export async function importBackup(backup: Backup): Promise<ImportSummary> {
  const summary: ImportSummary = { attributes: 0, categories: 0, items: 0, skipped: 0, failed: 0 };
  const snapshot = await loadSnapshot();
  const attributeIds = new Map(
    snapshot.attributes.map((attribute) => [attribute.name, attribute.id])
  );
  const categoryIds = new Map(snapshot.categories.map((category) => [category.name, category.id]));
  const existingItems = new Set(
    snapshot.items.map((item) => `${item.categoryId}:${item.name.toLocaleLowerCase()}`)
  );

  for (const attribute of backup.attributes) {
    if (attributeIds.has(attribute.name)) continue;
    try {
      const created = await createAttribute(attribute);
      attributeIds.set(created.name, created.id);
      summary.attributes += 1;
    } catch {
      summary.failed += 1;
    }
  }

  for (const category of backup.categories) {
    try {
      let categoryId = categoryIds.get(category.name);
      let assigned = new Set<number>();
      if (categoryId === undefined) {
        const created = await createCategory(category.name, category.description);
        categoryId = created.id;
        categoryIds.set(created.name, created.id);
        summary.categories += 1;
      } else if (category.attributes.length > 0) {
        assigned = new Set(
          (await getCategoryAttributes(categoryId)).map((field) => field.attributeId)
        );
      }
      for (const field of category.attributes) {
        const attributeId = attributeIds.get(field.name);
        if (attributeId !== undefined && !assigned.has(attributeId)) {
          await assignCategoryAttribute(categoryId, attributeId, field.required);
        }
      }
    } catch {
      summary.failed += 1;
    }
  }

  for (const item of backup.items) {
    const categoryId = categoryIds.get(item.category);
    if (categoryId === undefined) {
      summary.failed += 1;
      continue;
    }
    if (existingItems.has(`${categoryId}:${item.name.toLocaleLowerCase()}`)) {
      summary.skipped += 1;
      continue;
    }
    try {
      await createItem({
        name: item.name,
        categoryId,
        description: item.description,
        images: item.images.slice(0, MAX_ITEM_IMAGES),
        favorite: item.favorite,
        attributeValues: Object.entries(item.values).flatMap(([name, value]) => {
          const attributeId = attributeIds.get(name);
          return attributeId === undefined ? [] : [{ attributeId, value }];
        }),
      });
      summary.items += 1;
    } catch {
      summary.failed += 1;
    }
  }
  return summary;
}
