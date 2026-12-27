import {
  ATTRIBUTE_DATA_TYPES,
  FILTER_OPERATORS,
  MAX_ITEM_IMAGES,
  REPORT_MEASURES,
  type Attribute,
  type AttributeFilter,
  type ReportInput,
} from "shared";
import { createAttribute } from "../services/attribute.service";
import {
  assignCategoryAttribute,
  getCategoryAttributes,
} from "../services/category-attribute.service";
import { createCategory } from "../services/category.service";
import { loadSnapshot, type Snapshot } from "../services/collection.service";
import { createItem } from "../services/item.service";
import { createReport, getReports } from "../services/report.service";
import { isHttpLink, resolveImageUrl } from "./images";

interface BackupAttribute {
  name: string;
  dataType: Attribute["dataType"];
  options: string[];
  featured: boolean;
  unit: string;
  backlog: boolean;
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

type BackupReport = Pick<ReportInput, "name" | "measure" | "favoritesOnly" | "showOnHome"> & {
  attribute: string | null;
  category: string | null;
  filters: (Pick<AttributeFilter, "operator" | "value"> & { attribute: string })[];
};

export interface Backup {
  version: 1;
  attributes: BackupAttribute[];
  categories: BackupCategory[];
  items: BackupItem[];
  reports: BackupReport[];
}

export interface ImportSummary {
  attributes: number;
  categories: number;
  items: number;
  reports: number;
  skipped: number;
  skippedReports: number;
  failed: number;
}

export async function buildBackup({ items, categories, attributes }: Snapshot): Promise<Backup> {
  const attributeNames = new Map(attributes.map((attribute) => [attribute.id, attribute.name]));
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const [assignments, reports] = await Promise.all([
    Promise.all(
      categories.map(async (category) => ({
        category,
        fields: await getCategoryAttributes(category.id),
      }))
    ),
    getReports(),
  ]);
  const assigned = new Map(
    assignments.map(({ category, fields }) => [
      category.id,
      new Set(fields.map((field) => field.attributeId)),
    ])
  );
  return {
    version: 1,
    attributes: attributes.map(({ name, dataType, options, featured, unit, backlog }) => ({
      name,
      dataType,
      options,
      featured,
      unit,
      backlog,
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
          // One unassigned from the category would make the import reject the whole item.
          const name = assigned.get(item.categoryId)?.has(entry.attributeId)
            ? attributeNames.get(entry.attributeId)
            : undefined;
          return name ? [[name, entry.value]] : [];
        })
      ),
    })),
    // One pointing at something deleted can't be described by name, so it is left out.
    reports: reports.flatMap((report) => {
      const attribute = report.attributeId === null ? null : attributeNames.get(report.attributeId);
      const category = report.categoryId === null ? null : categoryNames.get(report.categoryId);
      const filters = report.filters.flatMap(({ attributeId, operator, value }) => {
        const name = attributeNames.get(attributeId);
        return name ? [{ attribute: name, operator, value }] : [];
      });
      if (attribute === undefined || category === undefined) return [];
      if (filters.length < report.filters.length) return [];
      const { name, measure, favoritesOnly, showOnHome } = report;
      return [{ name, measure, favoritesOnly, showOnHome, attribute, category, filters }];
    }),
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
      unit: text(entry.unit),
      backlog: entry.backlog === true,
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
  const reports: BackupReport[] = [];
  for (const entry of Array.isArray(data.reports) ? data.reports : []) {
    if (!isRecord(entry) || !text(entry.name)) continue;
    const measure = REPORT_MEASURES.find((option) => option === entry.measure);
    if (!measure) continue;
    reports.push({
      name: text(entry.name),
      measure,
      favoritesOnly: entry.favoritesOnly === true,
      showOnHome: entry.showOnHome === true,
      attribute: text(entry.attribute) || null,
      category: text(entry.category) || null,
      filters: (Array.isArray(entry.filters) ? entry.filters : []).flatMap((filter) => {
        if (!isRecord(filter)) return [];
        const operator = FILTER_OPERATORS.find((option) => option === filter.operator);
        return operator && text(filter.attribute)
          ? [{ attribute: text(filter.attribute), operator, value: text(filter.value) }]
          : [];
      }),
    });
  }
  return { version: 1, attributes, categories, items, reports };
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
      unit: "",
      backlog: false,
    })),
    categories: [...categories].map(([name, used]) => ({
      name,
      description: null,
      attributes: [...used].map((attributeName) => ({ name: attributeName, required: false })),
    })),
    items,
    reports: [],
  };
}

export function parseImportFile(raw: string): Backup | null {
  return raw.trimStart().startsWith("{") ? parseBackup(raw) : parseCsvBackup(raw);
}

export async function importBackup(backup: Backup): Promise<ImportSummary> {
  const summary: ImportSummary = {
    attributes: 0,
    categories: 0,
    items: 0,
    reports: 0,
    skipped: 0,
    skippedReports: 0,
    failed: 0,
  };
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

  if (backup.reports.length === 0) return summary;
  const reportNames = new Set(
    (await getReports()).map((report) => report.name.toLocaleLowerCase())
  );
  for (const { attribute, category, filters, ...report } of backup.reports) {
    if (reportNames.has(report.name.toLocaleLowerCase())) {
      summary.skippedReports += 1;
      continue;
    }
    const attributeId = attribute === null ? null : attributeIds.get(attribute);
    const categoryId = category === null ? null : categoryIds.get(category);
    const resolved = filters.flatMap(({ attribute: name, operator, value }) => {
      const id = attributeIds.get(name);
      return id === undefined ? [] : [{ attributeId: id, operator, value }];
    });
    if (attributeId === undefined || categoryId === undefined || resolved.length < filters.length) {
      summary.failed += 1;
      continue;
    }
    try {
      await createReport({ ...report, attributeId, categoryId, filters: resolved });
      summary.reports += 1;
    } catch {
      summary.failed += 1;
    }
  }
  return summary;
}
