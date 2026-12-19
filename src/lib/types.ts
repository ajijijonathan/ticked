export interface UserSummary {
  id: string;
  email: string;
  name: string | null;
}

export interface ItemDTO {
  id: string;
  title: string;
  notes: string | null;
  isDone: boolean;
  dueDate: string | null;
  listId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListWithItemsDTO {
  id: string;
  title: string;
  color: string;
  createdAt: string;
  updatedAt: string;
  items: ItemDTO[];
}

export type StatusFilter = "all" | "open" | "done";

export const LIST_COLORS = [
  { name: "Ember", value: "#d95d39" },
  { name: "Sage", value: "#2e7d63" },
  { name: "Ochre", value: "#d98a1c" },
  { name: "Cobalt", value: "#2f6690" },
  { name: "Plum", value: "#8f4f78" },
  { name: "Slate", value: "#57534e" },
] as const;
