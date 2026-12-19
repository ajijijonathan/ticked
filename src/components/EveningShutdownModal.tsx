"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Flame,
  Loader2,
  MoonStar,
  Sparkles,
  Sunset,
  X,
} from "lucide-react";
import {
  formatDueDateLabel,
  getDueStatus,
  getLocalDateKey,
  getTodayDateString,
  getTomorrowDateString,
} from "@/lib/dates";
import type { ItemDTO, ListWithItemsDTO } from "@/lib/types";

interface EveningShutdownModalProps {
  open: boolean;
  lists: ListWithItemsDTO[];
  dateStamp: string;
  onRolloverToTomorrow: (items: ItemDTO[]) => Promise<number>;
  onClose: () => void;
}

interface UnfinishedEntry {
  item: ItemDTO;
  listTitle: string;
  listColor: string;
  status: "overdue" | "today";
}

function computeStreakDays(lists: ListWithItemsDTO[]): number {
  const completedKeys = new Set<string>();
  for (const list of lists) {
    for (const item of list.items) {
      if (item.isDone && item.completedAt) {
        const key = getLocalDateKey(item.completedAt);
        if (key) completedKeys.add(key);
      }
    }
  }

  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  // If nothing completed today yet, start checking from yesterday
  const todayKey = getTodayDateString();
  if (!completedKeys.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, "0");
    const d = String(cursor.getDate()).padStart(2, "0");
    const key = `${y}-${m}-${d}`;
    if (!completedKeys.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function EveningShutdownModal({
  open,
  lists,
  dateStamp,
  onRolloverToTomorrow,
  onClose,
}: EveningShutdownModalProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isRollingOver, setIsRollingOver] = useState(false);
  const [shutdownComplete, setShutdownComplete] = useState(false);
  const [rolledCount, setRolledCount] = useState(0);

  const { completedToday, unfinishedEditable, streakDays, tomorrowStr } =
    useMemo(() => {
      const todayKey = getTodayDateString();
      const tomorrow = getTomorrowDateString();
      const wins: Array<{ item: ItemDTO; listTitle: string; listColor: string }> =
        [];
      const unfinished: UnfinishedEntry[] = [];

      for (const list of lists) {
        const canEdit = list.accessRole !== "viewer";
        for (const item of list.items) {
          if (item.isDone && item.completedAt) {
            if (getLocalDateKey(item.completedAt) === todayKey) {
              wins.push({ item, listTitle: list.title, listColor: list.color });
            }
          } else if (!item.isDone && canEdit) {
            const status = getDueStatus(item.dueDate, false);
            if (status === "overdue" || status === "today") {
              unfinished.push({
                item,
                listTitle: list.title,
                listColor: list.color,
                status,
              });
            }
          }
        }
      }

      return {
        completedToday: wins,
        unfinishedEditable: unfinished,
        streakDays: computeStreakDays(lists),
        tomorrowStr: tomorrow,
      };
    }, [lists]);

  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set(unfinishedEditable.map((e) => e.item.id)));
    setShutdownComplete(false);
    setRolledCount(0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, unfinishedEditable, onClose]);

  if (!open) return null;

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCompleteShutdown = async () => {
    const itemsToRoll = unfinishedEditable
      .filter((e) => selectedIds.has(e.item.id))
      .map((e) => e.item);

    if (itemsToRoll.length === 0) {
      setRolledCount(0);
      setShutdownComplete(true);
      return;
    }

    setIsRollingOver(true);
    const moved = await onRolloverToTomorrow(itemsToRoll);
    setIsRollingOver(false);
    setRolledCount(moved);
    setShutdownComplete(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/70 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isRollingOver) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shutdown-modal-title"
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-stone-900/10 bg-paper-elevated p-6 shadow-atelier-lg animate-fade-in dark:border-white/10 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300"
              aria-hidden="true"
            >
              <Sunset className="h-5 w-5" />
            </span>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
                {dateStamp || "Daily Wrap-Up"}
              </p>
              <h2
                id="shutdown-modal-title"
                className="text-lg font-semibold tracking-[-0.025em] text-ink dark:text-[#FAF7F2]"
              >
                Evening Shutdown
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close evening shutdown"
            className="rounded-lg p-1 text-ink-muted hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {shutdownComplete ? (
          <div className="mt-6 space-y-5 py-4 text-center animate-fade-in">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400">
              <MoonStar className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-serif text-2xl italic text-ink dark:text-[#FAF7F2]">
                Day closed. Rest well.
              </h3>
              <p className="mt-2 text-sm text-ink-soft dark:text-[#A39C92]">
                {rolledCount > 0
                  ? `Moved ${rolledCount} unfinished ${rolledCount === 1 ? "task" : "tasks"} cleanly to tomorrow (${tomorrowStr}).`
                  : "Your queue is tidy and ready for a calm start tomorrow."}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-ink w-full rounded-2xl py-3 text-sm"
            >
              Done for today
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Summary Strip: Today's Wins + Streak */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-sage-500/20 bg-sage-500/10 p-3.5 dark:border-sage-400/20 dark:bg-sage-400/10">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-sage-500 dark:text-sage-400">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Ticked Today
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink dark:text-[#FAF7F2]">
                  {completedToday.length}
                </p>
              </div>
              <div className="rounded-2xl border border-ember-500/20 bg-ember-500/[0.08] p-3.5 dark:border-ember-400/20 dark:bg-ember-400/10">
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ember-600 dark:text-ember-400">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  Active Streak
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink dark:text-[#FAF7F2]">
                  {streakDays} {streakDays === 1 ? "day" : "days"}
                </p>
              </div>
            </div>

            {/* Today's Wins Preview */}
            {completedToday.length > 0 && (
              <div>
                <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                  <Sparkles className="h-3 w-3 text-sage-500" aria-hidden="true" />
                  Completed Today
                </h3>
                <ul className="mt-2 max-h-28 space-y-1.5 overflow-y-auto pr-1">
                  {completedToday.slice(0, 6).map(({ item, listColor }) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2 rounded-xl bg-paper/70 px-3 py-1.5 text-xs text-ink-soft dark:bg-white/[0.03] dark:text-[#C4BDB3]"
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: listColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate line-through">{item.title}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Unfinished Tasks Rollover List */}
            <div className="border-t border-stone-900/[0.08] pt-4 dark:border-white/[0.08]">
              {unfinishedEditable.length === 0 ? (
                <div className="rounded-2xl border border-sage-500/20 bg-sage-500/10 px-4 py-4 text-center">
                  <p className="text-sm font-semibold text-ink dark:text-[#FAF7F2]">
                    Zero unfinished tasks due today
                  </p>
                  <p className="mt-1 text-xs text-ink-soft dark:text-[#A39C92]">
                    Everything scheduled for today is already cleared.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                      Roll Over to Tomorrow ({selectedIds.size}/
                      {unfinishedEditable.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedIds.size === unfinishedEditable.length) {
                          setSelectedIds(new Set());
                        } else {
                          setSelectedIds(
                            new Set(unfinishedEditable.map((e) => e.item.id))
                          );
                        }
                      }}
                      className="text-[11px] font-semibold text-ember-600 hover:underline dark:text-ember-400"
                    >
                      {selectedIds.size === unfinishedEditable.length
                        ? "Deselect all"
                        : "Select all"}
                    </button>
                  </div>

                  <ul className="mt-2.5 max-h-52 space-y-2 overflow-y-auto pr-1">
                    {unfinishedEditable.map(
                      ({ item, listTitle, listColor, status }) => {
                        const checked = selectedIds.has(item.id);
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              onClick={() => toggleSelection(item.id)}
                              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                                checked
                                  ? "border-ember-500/35 bg-ember-500/[0.07] dark:border-ember-400/35 dark:bg-ember-400/10"
                                  : "border-stone-900/[0.08] bg-paper/60 opacity-65 dark:border-white/[0.08] dark:bg-white/[0.02]"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                    checked
                                      ? "border-ember-500 bg-ember-500 text-white"
                                      : "border-stone-400/70 bg-transparent dark:border-white/30"
                                  }`}
                                >
                                  {checked && (
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                  )}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-ink dark:text-[#FAF7F2]">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-ink-muted dark:text-[#8E877E]">
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{ backgroundColor: listColor }}
                                      aria-hidden="true"
                                    />
                                    {listTitle}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`shrink-0 font-mono text-[10px] font-semibold ${
                                  status === "overdue"
                                    ? "text-ember-600 dark:text-ember-400"
                                    : "text-amber-700 dark:text-amber-300"
                                }`}
                              >
                                {formatDueDateLabel(item.dueDate)}
                              </span>
                            </button>
                          </li>
                        );
                      }
                    )}
                  </ul>
                </>
              )}
            </div>

            {/* Footer CTA */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isRollingOver}
                className="rounded-xl px-4 py-2.5 text-xs font-semibold text-ink-soft hover:bg-stone-900/5 dark:text-[#A39C92] dark:hover:bg-white/10"
              >
                Not yet
              </button>
              <button
                type="button"
                disabled={isRollingOver}
                onClick={() => void handleCompleteShutdown()}
                className="btn-ink gap-2 rounded-xl px-5 py-2.5 text-xs"
              >
                {isRollingOver ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Rescheduling...
                  </>
                ) : selectedIds.size > 0 ? (
                  <>
                    Roll {selectedIds.size}{" "}
                    {selectedIds.size === 1 ? "task" : "tasks"} to tomorrow
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    Complete shutdown
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
