export type DueStatus = "none" | "overdue" | "today" | "upcoming" | "completed";

export function toDateInputValue(isoString: string | null | undefined): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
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
