import type { Recurrence } from "./types";

export type DueStatus = "none" | "overdue" | "today" | "upcoming" | "completed";

export function toDateInputValue(isoString: string | null | undefined): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getTomorrowDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDateKey(isoString: string | null | undefined): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDueStatus(
  dueDate: string | null | undefined,
  isDone: boolean
): DueStatus {
  if (!dueDate) return "none";
  if (isDone) return "completed";

  const dueStr = toDateInputValue(dueDate);
  if (!dueStr) return "none";

  const todayStr = getTodayDateString();
  if (dueStr < todayStr) return "overdue";
  if (dueStr === todayStr) return "today";
  return "upcoming";
}

export function getDueDiffDays(dueDate: string | null | undefined): number | null {
  if (!dueDate) return null;
  const dueStr = toDateInputValue(dueDate);
  if (!dueStr) return null;

  const [year, month, day] = dueStr.split("-").map(Number);
  const localDate = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round(
    (localDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
}

export function isDueWithinNext7Days(
  dueDate: string | null | undefined,
  isDone: boolean
): boolean {
  if (isDone || !dueDate) return false;
  const diff = getDueDiffDays(dueDate);
  return diff !== null && diff >= 0 && diff <= 7;
}

export function formatDueDateLabel(dueDate: string | null | undefined): string {
  if (!dueDate) return "";
  const dueStr = toDateInputValue(dueDate);
  if (!dueStr) return "";

  const [year, month, day] = dueStr.split("-").map(Number);
  const localDate = new Date(year, month - 1, day);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (localDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";

  return localDate.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(localDate.getFullYear() !== today.getFullYear()
      ? { year: "numeric" }
      : {}),
  });
}

/**
 * Computes the next occurrence due date when completing a recurring task.
 * Uses the existing due date (or today if unset) anchored at 23:59:59 UTC.
 */
export function computeNextRecurrenceDate(
  currentDueDate: Date | null,
  recurrence: Recurrence
): Date | null {
  if (recurrence === "none") return null;

  const base = currentDueDate ? new Date(currentDueDate) : new Date();
  const next = new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 23, 59, 59, 0)
  );

  if (recurrence === "daily") {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (recurrence === "weekly") {
    next.setUTCDate(next.getUTCDate() + 7);
  } else if (recurrence === "monthly") {
    const targetMonth = next.getUTCMonth() + 1;
    const origDay = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(targetMonth);
    const daysInTargetMonth = new Date(
      Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)
    ).getUTCDate();
    next.setUTCDate(Math.min(origDay, daysInTargetMonth));
  }

  return next;
}
