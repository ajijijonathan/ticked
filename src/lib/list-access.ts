import { prisma } from "./prisma";
import type {
  ItemDTO,
  ListWithItemsDTO,
  Priority,
  Recurrence,
  ShareRole,
  SubtaskDTO,
} from "./types";

export type ListAccessRole = "owner" | ShareRole;

export interface ResolvedListAccess {
  listId: string;
  ownerUserId: string;
  role: ListAccessRole;
  canEditItems: boolean;
  canManageList: boolean;
}

const VALID_PRIORITIES = new Set<Priority>(["low", "medium", "high"]);
const VALID_RECURRENCES = new Set<Recurrence>([
  "none",
  "daily",
  "weekly",
  "monthly",
]);

function normalizePriority(val: string): Priority {
  return VALID_PRIORITIES.has(val as Priority) ? (val as Priority) : "medium";
}

function normalizeRecurrence(val: string): Recurrence {
  return VALID_RECURRENCES.has(val as Recurrence) ? (val as Recurrence) : "none";
}

function normalizeShareRole(val: string): ShareRole {
  return val === "viewer" ? "viewer" : "editor";
}

export const LIST_WITH_DETAILS_INCLUDE = {
  user: {
    select: {
      id: true,
      email: true,
      name: true,
    },
  },
  shares: {
    orderBy: { createdAt: "asc" as const },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
        },
      },
    },
  },
  items: {
    orderBy: [
      { isDone: "asc" as const },
      { position: "asc" as const },
      { createdAt: "desc" as const },
    ],
    include: {
      subtasks: {
        orderBy: [{ position: "asc" as const }, { createdAt: "asc" as const }],
      },
    },
  },
};

export function serializeSubtask(sub: {
  id: string;
  title: string;
  isDone: boolean;
  position: number;
  itemId: string;
  createdAt: Date;
  updatedAt: Date;
}): SubtaskDTO {
  return {
    id: sub.id,
    title: sub.title,
    isDone: sub.isDone,
    position: sub.position,
    itemId: sub.itemId,
    createdAt: sub.createdAt.toISOString(),
    updatedAt: sub.updatedAt.toISOString(),
  };
}

export function serializeItem(item: {
  id: string;
  title: string;
  notes: string | null;
  isDone: boolean;
  priority: string;
  position: number;
  recurrence: string;
  dueDate: Date | null;
  completedAt: Date | null;
  listId: string;
  createdAt: Date;
  updatedAt: Date;
  subtasks?: Array<{
    id: string;
    title: string;
    isDone: boolean;
    position: number;
    itemId: string;
    createdAt: Date;
    updatedAt: Date;
  }>;
}): ItemDTO {
  return {
    id: item.id,
    title: item.title,
    notes: item.notes,
    isDone: item.isDone,
    priority: normalizePriority(item.priority),
    position: item.position,
    recurrence: normalizeRecurrence(item.recurrence),
    dueDate: item.dueDate ? item.dueDate.toISOString() : null,
    completedAt: item.completedAt ? item.completedAt.toISOString() : null,
    listId: item.listId,
    subtasks: (item.subtasks ?? []).map(serializeSubtask),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export function serializeList(
  list: {
    id: string;
    title: string;
    color: string;
    userId: string;
    createdAt: Date;
    updatedAt: Date;
    user: { id: string; email: string; name: string | null };
    shares: Array<{
      id: string;
      listId: string;
      userId: string;
      role: string;
      createdAt: Date;
      user: { id: string; email: string; name: string | null };
    }>;
    items: Array<Parameters<typeof serializeItem>[0]>;
  },
  currentUserId: string
): ListWithItemsDTO {
  const isOwner = list.userId === currentUserId;
  const myShare = list.shares.find((s) => s.userId === currentUserId);
  const accessRole: ListAccessRole = isOwner
    ? "owner"
    : normalizeShareRole(myShare?.role ?? "viewer");

  return {
    id: list.id,
    title: list.title,
    color: list.color,
    isOwner,
    accessRole,
    ownerName: list.user.name,
    ownerEmail: list.user.email,
    shares: list.shares.map((s) => ({
      id: s.id,
      listId: s.listId,
      userId: s.userId,
      role: normalizeShareRole(s.role),
      userEmail: s.user.email,
      userName: s.user.name,
      createdAt: s.createdAt.toISOString(),
    })),
    createdAt: list.createdAt.toISOString(),
    updatedAt: list.updatedAt.toISOString(),
    items: list.items.map(serializeItem),
  };
}

/**
 * Resolves the authenticated user's access level for a given list.
 * Returns null if the list does not exist OR the user has no access.
 */
export async function getListAccess(
  listId: string,
  userId: string
): Promise<ResolvedListAccess | null> {
  const list = await prisma.list.findFirst({
    where: {
      id: listId,
      OR: [{ userId }, { shares: { some: { userId } } }],
    },
    select: {
      id: true,
      userId: true,
      shares: {
        where: { userId },
        select: { role: true },
        take: 1,
      },
    },
  });

  if (!list) return null;

  if (list.userId === userId) {
    return {
      listId: list.id,
      ownerUserId: list.userId,
      role: "owner",
      canEditItems: true,
      canManageList: true,
    };
  }

  const shareRole = normalizeShareRole(list.shares[0]?.role ?? "viewer");
  return {
    listId: list.id,
    ownerUserId: list.userId,
    role: shareRole,
    canEditItems: shareRole === "editor",
    canManageList: false,
  };
}

/**
 * Resolves access to an item via its owning list (supports owned and shared lists).
 */
export async function getItemAccess(
  itemId: string,
  userId: string
): Promise<{
  itemId: string;
  listId: string;
  ownerUserId: string;
  role: ListAccessRole;
  canEditItems: boolean;
} | null> {
  const item = await prisma.item.findFirst({
    where: {
      id: itemId,
      list: {
        OR: [{ userId }, { shares: { some: { userId } } }],
      },
    },
    select: {
      id: true,
      listId: true,
      userId: true,
      list: {
        select: {
          userId: true,
          shares: {
            where: { userId },
            select: { role: true },
            take: 1,
          },
        },
      },
    },
  });

  if (!item) return null;

  if (item.list.userId === userId) {
    return {
      itemId: item.id,
      listId: item.listId,
      ownerUserId: item.list.userId,
      role: "owner",
      canEditItems: true,
    };
  }

  const shareRole = normalizeShareRole(item.list.shares[0]?.role ?? "viewer");
  return {
    itemId: item.id,
    listId: item.listId,
    ownerUserId: item.list.userId,
    role: shareRole,
    canEditItems: shareRole === "editor",
  };
}

/**
 * Fetches all lists accessible to the authenticated user (owned + shared).
 */
export async function fetchAccessibleLists(
  userId: string
): Promise<ListWithItemsDTO[]> {
  const lists = await prisma.list.findMany({
    where: {
      OR: [{ userId }, { shares: { some: { userId } } }],
    },
    orderBy: { createdAt: "asc" },
    include: LIST_WITH_DETAILS_INCLUDE,
  });

  // Sort owned lists first, then shared lists
  lists.sort((a, b) => {
    const aOwned = a.userId === userId ? 0 : 1;
    const bOwned = b.userId === userId ? 0 : 1;
    if (aOwned !== bOwned) return aOwned - bOwned;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  return lists.map((list) => serializeList(list, userId));
}
