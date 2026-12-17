import { apiClient } from "./apiClient";
import type { Attribute } from "shared";

export type AttributeInput = Pick<Attribute, "name" | "dataType" | "options" | "featured">;

export async function getAttributes(): Promise<Attribute[]> {
  const response = await apiClient.get<Attribute[]>("/attributes");
  return response.data;
}

export async function getAttributeById(id: number): Promise<Attribute> {
  const response = await apiClient.get<Attribute>(`/attributes/${id}`);
  return response.data;
}

export async function createAttribute(input: AttributeInput): Promise<Attribute> {
  const response = await apiClient.post<Attribute>("/attributes", input);
  return response.data;
}

export async function updateAttribute(id: number, input: AttributeInput): Promise<Attribute> {
  const response = await apiClient.put<Attribute>(`/attributes/${id}`, input);
  return response.data;
}

export async function deleteAttribute(id: number): Promise<void> {
  await apiClient.delete(`/attributes/${id}`);
}
