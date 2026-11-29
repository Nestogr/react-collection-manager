import { apiClient } from "./apiClient";
import type { Item, ItemAttributeValueInput } from "shared";

export interface ItemInput {
  name: string;
  categoryId: number;
  description: string | null;
  image: string | null;
  imageFile: File | null;
  attributeValues: ItemAttributeValueInput[];
}

function toRequestBody({ imageFile, ...fields }: ItemInput) {
  if (!imageFile) return fields;
  const body = new FormData();
  body.append("payload", JSON.stringify(fields));
  body.append("image", imageFile);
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

export async function deleteItem(id: number): Promise<void> {
  await apiClient.delete(`/items/${id}`);
}
