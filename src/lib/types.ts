export type OAuthProviderName = "google" | "facebook";

export interface UserSummary {
  id: string;
  email: string;
  name: string | null;
  emailVerified: boolean;
  hasPassword: boolean;
  linkedProviders: OAuthProviderName[];
  isAdmin?: boolean;
}

export type Priority = "low" | "medium" | "high";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";
export type SortMode = "manual" | "priority" | "dueDate" | "newest";
export type ShareRole = "viewer" | "editor";
export type WorkspaceView = "overview" | "my-day" | "upcoming" | "list";

export interface SubtaskDTO {
  id: string;
  title: string;
  isDone: boolean;
  position: number;
  itemId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ListShareDTO {
  id: string;
  listId: string;
  userId: string;
  role: ShareRole;
  userEmail: string;
  userName: string | null;
  createdAt: string;
}

export interface ItemDTO {
  id: string;
  title: string;
  notes: string | null;
  isDone: boolean;
  priority: Priority;
  position: number;
  recurrence: Recurrence;
  dueDate: string | null;
  completedAt: string | null;
  listId: string;
  subtasks: SubtaskDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface ListWithItemsDTO {
  id: string;
  title: string;
  color: string;
  isOwner: boolean;
  accessRole: "owner" | ShareRole;
  ownerName: string | null;
  ownerEmail: string;
  shares: ListShareDTO[];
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

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};
