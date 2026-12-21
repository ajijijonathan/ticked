"use client";

import React, { useMemo } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Flag,
  ListChecks,
  Repeat,
  Sun,
  Sunset,
  Timer,
} from "lucide-react";
import {
  formatDueDateLabel,
  getDueDiffDays,
  getDueStatus,
  isDueWithinNext7Days,
  toDateInputValue,
} from "@/lib/dates";
import {
  PRIORITY_WEIGHT,
  type ItemDTO,
  type ListWithItemsDTO,
} from "@/lib/types";

interface SmartViewCanvasProps {
  mode: "my-day" | "upcoming";
  lists: ListWithItemsDTO[];
  dateStamp: string;
  focusedItemId: string | null;
  onSelectList: (listId: string) => void;
  onToggleDone: (item: ItemDTO) => Promise<void>;
  onStartFocus: (item: ItemDTO, listTitle: string) => void;
  onInspectItem: (item: ItemDTO) => void;
  onOpenShutdown: () => void;
}

interface SmartEntry {
  item: ItemDTO;
  listTitle: string;
  listColor: string;
  canEdit: boolean;
  status: ReturnType<typeof getDueStatus>;
  diffDays: number | null;
}

export function SmartViewCanvas({
  mode,
  lists,
  dateStamp,
  focusedItemId,
  onSelectList,
  onToggleDone,
  onStartFocus,
  onInspectItem,
  onOpenShutdown,
}: SmartViewCanvasProps) {
  const { overdueEntries, todayEntries, upcomingGroups, totalCount } =
    useMemo(() => {
      const overdue: SmartEntry[] = [];
      const today: SmartEntry[] = [];
      const upcomingByDate = new Map<
        string,
        { label: string; sortKey: string; entries: SmartEntry[] }
      >();

      for (const list of lists) {
        const canEdit = list.accessRole !== "viewer";
        for (const item of list.items) {
          if (item.isDone) continue;
          const status = getDueStatus(item.dueDate, false);
          const diffDays = getDueDiffDays(item.dueDate);
          const entry: SmartEntry = {
            item,
            listTitle: list.title,
            listColor: list.color,
            canEdit,
            status,
            diffDays,
          };

          if (mode === "my-day") {
            if (status === "overdue") overdue.push(entry);
            else if (status === "today") today.push(entry);
          } else {
            if (status === "overdue") {
              overdue.push(entry);
            } else if (isDueWithinNext7Days(item.dueDate, false)) {
              const key = toDateInputValue(item.dueDate);
              const label = formatDueDateLabel(item.dueDate);
              const existing = upcomingByDate.get(key);
              if (existing) {
                existing.entries.push(entry);
              } else {
                upcomingByDate.set(key, {
                  label,
                  sortKey: key,
                  entries: [entry],
                });
              }
            }
          }
        }
      }

      const sortEntries = (arr: SmartEntry[]) =>
        arr.sort((a, b) => {
          const pDiff =
            PRIORITY_WEIGHT[b.item.priority] - PRIORITY_WEIGHT[a.item.priority];
          if (pDiff !== 0) return pDiff;
          return (a.item.dueDate ?? "").localeCompare(b.item.dueDate ?? "");
        });

      sortEntries(overdue);
      sortEntries(today);

      const groups = Array.from(upcomingByDate.values())
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
        .map((g) => ({ ...g, entries: sortEntries(g.entries) }));

      const total =
        mode === "my-day"
          ? overdue.length + today.length
          : overdue.length +
            groups.reduce((sum, g) => sum + g.entries.length, 0);

      return {
        overdueEntries: overdue,
        todayEntries: today,
        upcomingGroups: groups,
        totalCount: total,
      };
    }, [lists, mode]);

  const renderEntryRow = (entry: SmartEntry) => {
    const { item, listTitle, listColor, canEdit, status } = entry;
    const doneSubs = item.subtasks.filter((s) => s.isDone).length;
    const isFocused = focusedItemId === item.id;

    return (
      <li
        key={item.id}
        className={`group flex items-start justify-between gap-3 rounded-[20px] border px-4 py-3.5 transition-all duration-200 ${
          status === "overdue"
            ? "border-ember-500/25 bg-gradient-to-r from-ember-500/[0.08] via-paper-elevated/90 to-paper-elevated/90 shadow-atelier-xs dark:border-ember-400/25 dark:from-ember-500/[0.12] dark:via-obsidian-card/85 dark:to-obsidian-card/85"
            : "border-stone-900/[0.08] bg-paper-elevated/85 shadow-atelier-xs backdrop-blur-md hover:border-stone-900/[0.15] dark:border-[#FAF6F0]/[0.08] dark:bg-obsidian-card/80 dark:hover:border-[#FAF6F0]/[0.15]"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <button
            type="button"
            role="checkbox"
            aria-checked={item.isDone}
            disabled={!canEdit}
            aria-label={`Mark "${item.title}" as done`}
            onClick={() => void onToggleDone(item)}
            className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.75px] border-stone-400/70 bg-paper-elevated transition-all hover:border-ember-500 hover:bg-ember-500/10 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/25 dark:bg-white/[0.03] dark:hover:border-ember-400"
          />

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => onInspectItem(item)}
              className="block w-full text-left focus:outline-none"
            >
              <p className="text-[14.5px] font-medium leading-snug text-ink break-words transition-colors group-hover:text-ember-700 dark:text-[#F5F1E8] dark:group-hover:text-ember-300">
                {item.title}
              </p>

              {item.notes && (
                <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-xs leading-relaxed text-ink-soft dark:text-[#9C958B]">
                  {item.notes}
                </p>
              )}
            </button>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectList(item.listId)}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-ink-soft transition-colors hover:bg-stone-900/10 hover:text-ink dark:bg-white/[0.06] dark:text-[#C4BDB3] dark:hover:bg-white/10"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: listColor }}
                  aria-hidden="true"
                />
                {listTitle}
              </button>

              {item.priority !== "medium" && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                    item.priority === "high"
                      ? "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                      : "bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300"
                  }`}
                >
                  <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                  {item.priority}
                </span>
              )}

              {item.recurrence !== "none" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2 py-0.5 font-mono text-[10px] font-medium capitalize text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                  <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                  {item.recurrence}
                </span>
              )}

              {item.subtasks.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                  <ListChecks className="h-2.5 w-2.5" aria-hidden="true" />
                  {doneSubs}/{item.subtasks.length}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onStartFocus(item, listTitle)}
            title="Start Focus Timer on this task"
            aria-label={`Focus on "${item.title}"`}
            className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all ${
              isFocused
                ? "border-ember-500/40 bg-ember-500/15 text-ember-700 dark:border-ember-400/40 dark:text-ember-300"
                : "border-stone-900/10 bg-paper text-ink-soft hover:border-ember-500/40 hover:text-ember-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:text-ember-300"
            }`}
          >
            <Timer className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
              status === "overdue"
                ? "bg-ember-500/15 text-ember-700 dark:bg-ember-500/20 dark:text-ember-300"
                : status === "today"
                  ? "bg-amber-500/15 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300"
                  : "bg-stone-900/[0.06] text-ink-soft dark:bg-white/[0.06] dark:text-[#B5AEA4]"
            }`}
          >
            {status === "overdue" ? (
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Calendar className="h-3 w-3" aria-hidden="true" />
            )}
            {formatDueDateLabel(item.dueDate)}
          </span>
        </div>
      </li>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Smart View Hero Header */}
      <section className="atelier-surface relative overflow-hidden rounded-[26px] p-6 sm:p-7 animate-rise-in">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-ember-500/[0.14] blur-3xl dark:bg-ember-500/[0.18]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              {mode === "my-day" ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {dateStamp || "Smart Queue"} · Cross-Collection
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[2rem] dark:text-[#FAF7F2]">
              {mode === "my-day" ? "My Day" : "Upcoming · Next 7 Days"}
            </h1>
            <p className="mt-1 text-sm text-ink-soft dark:text-[#A39C92]">
              {mode === "my-day"
                ? "Everything overdue or due today across all your private and shared collections."
                : "Your 7-day horizon sorted by due date and priority."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === "my-day" && (
              <button
                type="button"
                onClick={onOpenShutdown}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3.5 py-1.5 text-xs font-semibold text-amber-800 shadow-atelier-xs transition-all hover:border-amber-500/50 hover:bg-amber-500/20 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/25"
              >
                <Sunset className="h-3.5 w-3.5" aria-hidden="true" />
                Evening Shutdown
              </button>
            )}
            <span className="rounded-full border border-stone-900/10 bg-paper/80 px-4 py-1.5 font-mono text-xs font-semibold tabular-nums text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-[#FAF7F2]">
              {totalCount} {totalCount === 1 ? "task" : "tasks"}
            </span>
          </div>
        </div>
      </section>

      {totalCount === 0 ? (
        <div className="atelier-surface rounded-[26px] px-6 py-14 text-center animate-rise-in">
          <CheckCircle2
            className="mx-auto h-9 w-9 text-sage-500 dark:text-sage-400"
            aria-hidden="true"
          />
          <p className="mt-3 font-serif text-xl italic text-ink dark:text-[#FAF7F2]">
            {mode === "my-day"
              ? "Your day is completely clear."
              : "Nothing scheduled in the next 7 days."}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted dark:text-[#8E877E]">
            Add due dates to any task in your collections to surface them here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {overdueEntries.length > 0 && (
            <section aria-label="Overdue tasks" className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Overdue ({overdueEntries.length})
                </h2>
              </div>
              <ul role="list" className="space-y-2.5">
                {overdueEntries.map(renderEntryRow)}
              </ul>
            </section>
          )}

          {mode === "my-day" && todayEntries.length > 0 && (
            <section aria-label="Due today" className="space-y-3">
              <h2 className="px-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                Due Today ({todayEntries.length})
              </h2>
              <ul role="list" className="space-y-2.5">
                {todayEntries.map(renderEntryRow)}
              </ul>
            </section>
          )}

          {mode === "upcoming" &&
            upcomingGroups.map((group) => (
              <section
                key={group.sortKey}
                aria-label={`Due ${group.label}`}
                className="space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                    {group.label} · {group.sortKey}
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-ink-muted dark:text-[#8E877E]">
                    {group.entries.length}
                  </span>
                </div>
                <ul role="list" className="space-y-2.5">
                  {group.entries.map(renderEntryRow)}
                </ul>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
