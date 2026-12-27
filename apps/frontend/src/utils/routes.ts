export const ROUTES = {
  collection: "/",
  itemsRoot: "/items",
  newItem: "/items/new",
  item: "/items/:id",
  editItem: "/items/:id/edit",
  categories: "/categories",
  attributes: "/attributes",
  backlog: "/backlog",
  stats: "/stats",
  data: "/data",
  users: "/users",
} as const;

export function itemPath(id: number) {
  return ROUTES.item.replace(":id", String(id));
}

export function itemEditPath(id: number) {
  return ROUTES.editItem.replace(":id", String(id));
}

export function newItemPath(categoryId?: number | null) {
  return categoryId ? `${ROUTES.newItem}?category=${categoryId}` : ROUTES.newItem;
}

export function parseId(param: string | null | undefined): number | null {
  if (!param || !/^\d+$/.test(param)) return null;
  const id = Number(param);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function findCategoryParam(
  searchParams: URLSearchParams,
  categories: { id: number }[]
): number | null {
  const id = parseId(searchParams.get("category"));
  return categories.some((category) => category.id === id) ? id : null;
}
