export type ListMode =
  | { type: "idle" }
  | { type: "creating" }
  | { type: "editing"; id: number }
  | { type: "confirmingDelete"; id: number; error: string | null };

export type RowMode = "view" | "editing" | "confirmingDelete";

export type ListView =
  { type: "loading" } | { type: "error"; message: string } | { type: "empty" } | { type: "list" };

export const IDLE: ListMode = { type: "idle" };

export function getRowMode(mode: ListMode, id: number): RowMode {
  if (mode.type === "editing" && mode.id === id) return "editing";
  if (mode.type === "confirmingDelete" && mode.id === id) return "confirmingDelete";
  return "view";
}

export function sortByName<T extends { name: string }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => a.name.localeCompare(b.name));
}
