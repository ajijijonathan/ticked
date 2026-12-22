import type {
  ItemDTO,
  ListWithItemsDTO,
  Recurrence,
  UserSummary,
} from "./types";

export const DEMO_STORAGE_KEY = "ticked-demo-workspace-v1";

export const DEMO_USER: UserSummary = {
  id: "demo-guest",
  email: "guest@ticked.demo",
  name: "Guest",
  emailVerified: true,
  hasPassword: false,
  linkedProviders: [],
  isAdmin: false,
};

function offsetIsoDate(daysFromToday: number): string {
  const now = new Date();
  const target = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + daysFromToday,
      23,
      59,
      59,
      0
    )
  );
  return target.toISOString();
}

export function computeNextDemoDueDate(
  currentDueDate: string | null,
  recurrence: Recurrence
): string | null {
  if (recurrence === "none") return null;
  const base = currentDueDate ? new Date(currentDueDate) : new Date();
  const safeBase = Number.isNaN(base.getTime()) ? new Date() : base;
  const next = new Date(
    Date.UTC(
      safeBase.getUTCFullYear(),
      safeBase.getUTCMonth(),
      safeBase.getUTCDate(),
      23,
      59,
      59,
      0
    )
  );
  if (recurrence === "daily") {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (recurrence === "weekly") {
    next.setUTCDate(next.getUTCDate() + 7);
  } else if (recurrence === "monthly") {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next.toISOString();
}

export function createInitialDemoLists(): ListWithItemsDTO[] {
  const nowIso = new Date().toISOString();
  const yesterdayIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: "demo-list-work",
      title: "Studio & Work",
      color: "#d95d39",
      isOwner: true,
      accessRole: "owner",
      ownerName: "Guest",
      ownerEmail: DEMO_USER.email,
      shares: [],
      createdAt: yesterdayIso,
      updatedAt: nowIso,
      items: [
        {
          id: "demo-item-1",
          title: "Finalize Q2 product roadmap deck",
          notes:
            "Key slides to tighten before Friday's review:\n- Q2 focus metrics & retention goals\n- Design polish milestones\n- Launch timeline & owner sign-offs",
          isDone: false,
          priority: "high",
          position: 0,
          recurrence: "none",
          dueDate: offsetIsoDate(0),
          completedAt: null,
          listId: "demo-list-work",
          subtasks: [
            {
              id: "demo-sub-1",
              title: "Pull updated active user numbers",
              isDone: true,
              position: 0,
              itemId: "demo-item-1",
              createdAt: yesterdayIso,
              updatedAt: nowIso,
            },
            {
              id: "demo-sub-2",
              title: "Add 2-minute live product walkthrough slide",
              isDone: false,
              position: 1,
              itemId: "demo-item-1",
              createdAt: yesterdayIso,
              updatedAt: nowIso,
            },
            {
              id: "demo-sub-3",
              title: "Share preview link with design team",
              isDone: false,
              position: 2,
              itemId: "demo-item-1",
              createdAt: yesterdayIso,
              updatedAt: nowIso,
            },
          ],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
        {
          id: "demo-item-2",
          title: "Reply to partnership inquiry email",
          notes: "Keep it brief — propose a 20-minute intro call on Thursday.",
          isDone: false,
          priority: "medium",
          position: 1,
          recurrence: "none",
          dueDate: offsetIsoDate(-1),
          completedAt: null,
          listId: "demo-list-work",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
        {
          id: "demo-item-3",
          title: "Weekly team sync & priority check-in",
          notes: "Review blockers and celebrate shipped wins.",
          isDone: false,
          priority: "medium",
          position: 2,
          recurrence: "weekly",
          dueDate: offsetIsoDate(2),
          completedAt: null,
          listId: "demo-list-work",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
        {
          id: "demo-item-4",
          title: "Publish release notes for v1.4",
          notes: null,
          isDone: true,
          priority: "low",
          position: 3,
          recurrence: "none",
          dueDate: offsetIsoDate(0),
          completedAt: nowIso,
          listId: "demo-list-work",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
      ],
    },
    {
      id: "demo-list-personal",
      title: "Personal",
      color: "#2e7d63",
      isOwner: true,
      accessRole: "owner",
      ownerName: "Guest",
      ownerEmail: DEMO_USER.email,
      shares: [],
      createdAt: yesterdayIso,
      updatedAt: nowIso,
      items: [
        {
          id: "demo-item-5",
          title: "30-minute evening walk without phone",
          notes: "Good reset before Evening Shutdown.",
          isDone: false,
          priority: "medium",
          position: 0,
          recurrence: "daily",
          dueDate: offsetIsoDate(0),
          completedAt: null,
          listId: "demo-list-personal",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
        {
          id: "demo-item-6",
          title: "Pick up fresh coffee beans & oat milk",
          notes: "Try the light Ethiopian roast from the corner roaster.",
          isDone: false,
          priority: "low",
          position: 1,
          recurrence: "none",
          dueDate: offsetIsoDate(1),
          completedAt: null,
          listId: "demo-list-personal",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
        {
          id: "demo-item-7",
          title: "Read 20 pages before bed",
          notes: null,
          isDone: true,
          priority: "low",
          position: 2,
          recurrence: "daily",
          dueDate: offsetIsoDate(0),
          completedAt: nowIso,
          listId: "demo-list-personal",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
      ],
    },
    {
      id: "demo-list-weekend",
      title: "Weekend Reset",
      color: "#d98a1c",
      isOwner: true,
      accessRole: "owner",
      ownerName: "Guest",
      ownerEmail: DEMO_USER.email,
      shares: [],
      createdAt: yesterdayIso,
      updatedAt: nowIso,
      items: [
        {
          id: "demo-item-8",
          title: "Organize desk cables & clean monitor",
          notes: "Label the USB-C hub cables while everything is unplugged.",
          isDone: false,
          priority: "low",
          position: 0,
          recurrence: "none",
          dueDate: offsetIsoDate(4),
          completedAt: null,
          listId: "demo-list-weekend",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
        {
          id: "demo-item-9",
          title: "Plan Sunday brunch with friends",
          notes: "Confirm headcount:\n- Farooq\n- Maya\n- David",
          isDone: false,
          priority: "medium",
          position: 1,
          recurrence: "none",
          dueDate: offsetIsoDate(5),
          completedAt: null,
          listId: "demo-list-weekend",
          subtasks: [],
          createdAt: yesterdayIso,
          updatedAt: nowIso,
        },
      ],
    },
  ];
}

export function loadDemoLists(): ListWithItemsDTO[] {
  if (typeof window === "undefined") {
    return createInitialDemoLists();
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createInitialDemoLists();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return createInitialDemoLists();
    return parsed as ListWithItemsDTO[];
  } catch {
    return createInitialDemoLists();
  }
}

export function saveDemoLists(lists: ListWithItemsDTO[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(lists));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDemoLists(): ListWithItemsDTO[] {
  const fresh = createInitialDemoLists();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return fresh;
}

export function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

export function normalizeDemoDueDate(dueDate: string | null | undefined): string | null {
  if (!dueDate) return null;
  const trimmed = dueDate.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T23:59:59.000Z`;
  }
  return trimmed;
}

export function createNextDemoRecurringItem(item: ItemDTO): ItemDTO | null {
  if (item.recurrence === "none") return null;
  const nextDue = computeNextDemoDueDate(item.dueDate, item.recurrence);
  const nowIso = new Date().toISOString();
  const nextId = makeLocalId("demo-item");
  return {
    id: nextId,
    title: item.title,
    notes: item.notes,
    isDone: false,
    priority: item.priority,
    position: 0,
    recurrence: item.recurrence,
    dueDate: nextDue,
    completedAt: null,
    listId: item.listId,
    subtasks: item.subtasks.map((s, idx) => ({
      id: makeLocalId("demo-sub"),
      title: s.title,
      isDone: false,
      position: idx,
      itemId: nextId,
      createdAt: nowIso,
      updatedAt: nowIso,
    })),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
