export interface Item {
  id: number;
  name: string;
  categoryId: number;
  description: string | null;
  image: string | null;
  missingRequired: string[];
}
