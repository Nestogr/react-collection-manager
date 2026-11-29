import { apiClient } from "./apiClient";
import type { ItemAttributeValue, ItemAttributeValueWithAttribute } from "shared";

export async function getItemAttributes(
  itemId: number
): Promise<ItemAttributeValueWithAttribute[]> {
  const response = await apiClient.get<ItemAttributeValueWithAttribute[]>(
    `/items/${itemId}/attributes`
  );
  return response.data;
}

export async function assignItemAttribute(
  itemId: number,
  attributeId: number,
  value: string
): Promise<ItemAttributeValue> {
  const response = await apiClient.post<ItemAttributeValue>(`/items/${itemId}/attributes`, {
    attributeId,
    value,
  });
  return response.data;
}

export async function updateItemAttribute(
  itemId: number,
  attributeId: number,
  value: string
): Promise<ItemAttributeValue> {
  const response = await apiClient.put<ItemAttributeValue>(
    `/items/${itemId}/attributes/${attributeId}`,
    { value }
  );
  return response.data;
}

export async function unassignItemAttribute(itemId: number, attributeId: number): Promise<void> {
  await apiClient.delete(`/items/${itemId}/attributes/${attributeId}`);
}

export async function getItemAttributeValueMap(itemId: number): Promise<Map<number, string>> {
  const values = await getItemAttributes(itemId);
  return new Map(values.map((entry) => [entry.attributeId, entry.value]));
}

export async function assignItemAttributeValues(
  itemId: number,
  values: Map<number, string>
): Promise<void> {
  await Promise.all(
    [...values]
      .filter(([, value]) => value !== "")
      .map(([attributeId, value]) => assignItemAttribute(itemId, attributeId, value))
  );
}

export async function syncItemAttributeValues(
  itemId: number,
  values: Map<number, string>,
  removeUnlisted: boolean
): Promise<void> {
  const saved = await getItemAttributeValueMap(itemId);
  const requests: Promise<unknown>[] = [];

  for (const [attributeId, value] of values) {
    const savedValue = saved.get(attributeId);
    if (value === "") {
      if (savedValue !== undefined) requests.push(unassignItemAttribute(itemId, attributeId));
    } else if (savedValue === undefined) {
      requests.push(assignItemAttribute(itemId, attributeId, value));
    } else if (savedValue !== value) {
      requests.push(updateItemAttribute(itemId, attributeId, value));
    }
  }

  if (removeUnlisted) {
    for (const attributeId of saved.keys()) {
      if (!values.has(attributeId)) requests.push(unassignItemAttribute(itemId, attributeId));
    }
  }

  await Promise.all(requests);
}
