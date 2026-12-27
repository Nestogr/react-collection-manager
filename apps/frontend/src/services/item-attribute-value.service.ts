import { apiClient } from "./apiClient";
import type { ItemAttributeValueWithAttribute } from "shared";

export async function getItemAttributeValueMap(itemId: number): Promise<Map<number, string>> {
  const response = await apiClient.get<ItemAttributeValueWithAttribute[]>(
    `/items/${itemId}/attributes`
  );
  return new Map(response.data.map((entry) => [entry.attributeId, entry.value]));
}

export async function markItem(itemId: number, attributeId: number, done: boolean) {
  await apiClient.put(`/items/${itemId}/attributes/${attributeId}`, { done });
}
