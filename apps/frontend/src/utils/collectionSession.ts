import { ROUTES } from "./routes";

const SEARCH_KEY = "collection.search";
const ORDER_KEY = "collection.order";
const PATH_KEY = "collection.path";

// Item pages go back and step through the list they were opened from.
export function rememberCollectionView(
  search: string,
  itemIds: number[],
  path: string = ROUTES.collection
) {
  sessionStorage.setItem(PATH_KEY, path);
  sessionStorage.setItem(SEARCH_KEY, search);
  sessionStorage.setItem(ORDER_KEY, JSON.stringify(itemIds));
}

/** Where an item page goes back to, and the translation key that names it. */
export function collectionBack() {
  const path = sessionStorage.getItem(PATH_KEY) ?? ROUTES.collection;
  return {
    to: `${path}${sessionStorage.getItem(SEARCH_KEY) ?? ""}`,
    labelKey: path === ROUTES.backlog ? "backlog.back" : "collection.back",
  };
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
