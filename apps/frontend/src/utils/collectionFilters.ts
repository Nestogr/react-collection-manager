import type { Attribute, AttributeDataType, Item } from "shared";

export type FilterOperator = "contains" | "eq" | "gt" | "lt";

export interface AttributeFilter {
  attributeId: number;
  operator: FilterOperator;
  value: string;
}

export type SortField = "name" | "added" | "category" | `attr:${number}`;
export type SortDirection = "asc" | "desc";
export type CollectionView = "grid" | "table";

export interface CollectionSort {
  field: SortField;
  direction: SortDirection;
}

export const FILTER_PARAM = "f";

export function operatorsFor(dataType: AttributeDataType): FilterOperator[] {
  if (dataType === "number" || dataType === "date") return ["eq", "gt", "lt"];
  if (dataType === "list" || dataType === "boolean") return ["eq"];
  return ["contains"];
}

export function parseFilters(
  searchParams: URLSearchParams,
  attributes: Attribute[]
): AttributeFilter[] {
  const filters: AttributeFilter[] = [];
  for (const raw of searchParams.getAll(FILTER_PARAM)) {
    const [id, operator, ...rest] = raw.split(":");
    const attribute = attributes.find((entry) => String(entry.id) === id);
    if (!attribute || !operator) continue;
    if (!operatorsFor(attribute.dataType).includes(operator as FilterOperator)) continue;
    filters.push({
      attributeId: attribute.id,
      operator: operator as FilterOperator,
      value: rest.join(":"),
    });
  }
  return filters;
}

export function serializeFilter(filter: AttributeFilter): string {
  return `${filter.attributeId}:${filter.operator}:${filter.value}`;
}

export function parseSort(searchParams: URLSearchParams, attributes: Attribute[]): CollectionSort {
  const raw = searchParams.get("sort") ?? "name";
  const attributeId = /^attr:(\d+)$/.exec(raw)?.[1];
  const field: SortField =
    raw === "added" || raw === "category"
      ? raw
      : attributeId && attributes.some((entry) => String(entry.id) === attributeId)
        ? (raw as SortField)
        : "name";
  return { field, direction: searchParams.get("dir") === "desc" ? "desc" : "asc" };
}

export function parseView(searchParams: URLSearchParams): CollectionView {
  return searchParams.get("view") === "table" ? "table" : "grid";
}

export function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}

export function valueOfAttribute(item: Item, attributeId: number): string | undefined {
  const value = item.values.find((entry) => entry.attributeId === attributeId)?.value;
  return value === undefined || value === "" ? undefined : value;
}

function compareValues(dataType: AttributeDataType, first: string, second: string): number {
  return dataType === "number" ? Number(first) - Number(second) : first.localeCompare(second);
}

function matchesFilter(item: Item, filter: AttributeFilter, attribute: Attribute): boolean {
  if (filter.value.trim() === "") return true;
  const value = valueOfAttribute(item, filter.attributeId);
  if (value === undefined) return false;
  if (filter.operator === "contains") return normalize(value).includes(normalize(filter.value));
  if (filter.operator === "eq") {
    return attribute.dataType === "number"
      ? Number(value) === Number(filter.value)
      : value === filter.value;
  }
  const comparison = compareValues(attribute.dataType, value, filter.value);
  return filter.operator === "gt" ? comparison > 0 : comparison < 0;
}

export function matchesFilters(
  item: Item,
  filters: AttributeFilter[],
  attributes: Attribute[]
): boolean {
  return filters.every((filter) => {
    const attribute = attributes.find((entry) => entry.id === filter.attributeId);
    return attribute ? matchesFilter(item, filter, attribute) : true;
  });
}

export function matchesQuery(item: Item, normalizedQuery: string): boolean {
  if (normalizedQuery === "") return true;
  return (
    normalize(item.name).includes(normalizedQuery) ||
    normalize(item.description ?? "").includes(normalizedQuery) ||
    item.values.some((entry) => normalize(entry.value).includes(normalizedQuery))
  );
}

export function sortItems(
  items: Item[],
  sort: CollectionSort,
  attributes: Attribute[],
  categoryNames: Map<number, string>
): Item[] {
  const factor = sort.direction === "asc" ? 1 : -1;
  const byName = (a: Item, b: Item) => a.name.localeCompare(b.name);
  const attributeId = /^attr:(\d+)$/.exec(sort.field)?.[1];
  const attribute = attributeId
    ? attributes.find((entry) => String(entry.id) === attributeId)
    : undefined;

  return [...items].sort((a, b) => {
    if (sort.field === "added") return (a.id - b.id) * factor || byName(a, b);
    if (sort.field === "category") {
      const first = categoryNames.get(a.categoryId) ?? "";
      const second = categoryNames.get(b.categoryId) ?? "";
      return first.localeCompare(second) * factor || byName(a, b);
    }
    if (attribute) {
      const first = valueOfAttribute(a, attribute.id);
      const second = valueOfAttribute(b, attribute.id);
      if (first === undefined || second === undefined) {
        if (first === second) return byName(a, b);
        return first === undefined ? 1 : -1;
      }
      const comparison = compareValues(attribute.dataType, first, second);
      return comparison * factor || byName(a, b);
    }
    return byName(a, b) * factor;
  });
}
