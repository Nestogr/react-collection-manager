import type { Attribute, Category, Item } from "shared";
import { getAttributes } from "./attribute.service";
import { getCategories } from "./category.service";
import { getItems } from "./item.service";

export interface Snapshot {
  items: Item[];
  categories: Category[];
  attributes: Attribute[];
}

export async function loadSnapshot(): Promise<Snapshot> {
  const [items, categories, attributes] = await Promise.all([
    getItems(),
    getCategories(),
    getAttributes(),
  ]);
  return { items, categories, attributes };
}
