export const MAX_ITEM_IMAGES = 10;

export interface ItemValue {
  attributeId: number;
  value: string;
}

export interface Item {
  id: number;
  name: string;
  categoryId: number;
  description: string | null;
  images: string[];
  favorite: boolean;
  values: ItemValue[];
  missingRequired: string[];
}
