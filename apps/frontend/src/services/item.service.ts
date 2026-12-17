import { apiClient } from "./apiClient";
import type { Item, ItemAttributeValueInput } from "shared";

export type ImageInput = string | File;

export interface ItemInput {
  name: string;
  categoryId: number;
  description: string | null;
  images: ImageInput[];
  favorite?: boolean;
  attributeValues: ItemAttributeValueInput[];
}

function toRequestBody({ images, ...fields }: ItemInput) {
  const files = images.filter((image): image is File => image instanceof File);
  let nextFile = 0;
  const payload = {
    ...fields,
    images: images.map((image) => (image instanceof File ? `upload:${nextFile++}` : image)),
  };
  if (files.length === 0) return payload;
  const body = new FormData();
  body.append("payload", JSON.stringify(payload));
  for (const file of files) body.append("images", file);
  return body;
}

export async function getItems(): Promise<Item[]> {
  const response = await apiClient.get<Item[]>("/items");
  return response.data;
}

export async function getItemById(id: number): Promise<Item> {
  const response = await apiClient.get<Item>(`/items/${id}`);
  return response.data;
}

export async function createItem(input: ItemInput): Promise<Item> {
  const response = await apiClient.post<Item>("/items", toRequestBody(input));
  return response.data;
}

export async function updateItem(id: number, input: ItemInput): Promise<Item> {
  const response = await apiClient.put<Item>(`/items/${id}`, toRequestBody(input));
  return response.data;
}

export async function setItemFavorite(id: number, favorite: boolean): Promise<Item> {
  const response = await apiClient.patch<Item>(`/items/${id}/favorite`, { favorite });
  return response.data;
}

export async function duplicateItem(id: number): Promise<Item> {
  const response = await apiClient.post<Item>(`/items/${id}/duplicate`);
  return response.data;
}

export async function deleteItem(id: number): Promise<void> {
  await apiClient.delete(`/items/${id}`);
}
