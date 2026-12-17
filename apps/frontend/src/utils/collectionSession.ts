import { ROUTES } from "./routes";

const SEARCH_KEY = "collection.search";
const ORDER_KEY = "collection.order";

export function rememberCollectionView(search: string, itemIds: number[]) {
  sessionStorage.setItem(SEARCH_KEY, search);
  sessionStorage.setItem(ORDER_KEY, JSON.stringify(itemIds));
}

export function collectionBackPath(): string {
  return `${ROUTES.collection}${sessionStorage.getItem(SEARCH_KEY) ?? ""}`;
}

export function collectionNeighbours(itemId: number): {
  previous: number | null;
  next: number | null;
} {
  let order: unknown;
  try {
    order = JSON.parse(sessionStorage.getItem(ORDER_KEY) ?? "[]");
  } catch {
    order = [];
  }
  const ids = Array.isArray(order)
    ? order.filter((id): id is number => typeof id === "number")
    : [];
  const index = ids.indexOf(itemId);
  if (index === -1) return { previous: null, next: null };
  return { previous: ids[index - 1] ?? null, next: ids[index + 1] ?? null };
}
