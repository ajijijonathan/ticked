"use client";

import React, { useMemo } from "react";
import { AlertCircle, Calendar, Command } from "lucide-react";
import { formatDueDateLabel, getDueStatus } from "@/lib/dates";
import type { ItemDTO, ListWithItemsDTO } from "@/lib/types";
import type { FocusSessionController, FocusTarget } from "@/lib/useFocusSession";
import { FocusTimerWidget } from "./FocusTimerWidget";

export type { FocusTarget };

interface FocusRailProps {
  lists: ListWithItemsDTO[];
  activeListId: string | null;
  focus: FocusSessionController;
  focusTarget: FocusTarget | null;
  openTaskOptions: FocusTarget[];
  onSelectList: (listId: string) => void;
  onSelectFocusTarget: (target: FocusTarget | null) => void;
  onCompleteFocusedTask: (item: ItemDTO) => Promise<void>;
}

export function FocusRail({
  lists,
  activeListId,
  focus,
  focusTarget,
  openTaskOptions,
  onSelectList,
  onSelectFocusTarget,
  onCompleteFocusedTask,
}: FocusRailProps) {
  const upcoming = useMemo(() => {
    const entries: Array<{
      item: ItemDTO;
      listTitle: string;
      listColor: string;
      status: ReturnType<typeof getDueStatus>;
    }> = [];

    for (const list of lists) {
      for (const item of list.items) {
        if (item.isDone || !item.dueDate) continue;
        entries.push({
          item,
          listTitle: list.title,
          listColor: list.color,
          status: getDueStatus(item.dueDate, false),
        });
      }
    }

    entries.sort((a, b) =>
      (a.item.dueDate ?? "").localeCompare(b.item.dueDate ?? "")
    );
    return entries.slice(0, 5);
  }, [lists]);

  const totalOpen = openTaskOptions.length;

  return (
    <aside
      aria-label="Focus timer and upcoming deadlines"
      className="sticky top-24 hidden h-fit w-72 shrink-0 space-y-4 xl:block"
    >
      {/* Built-in Pomodoro Focus Timer & Soundscapes */}
      <section className="atelier-surface rounded-[24px] p-5">
        <FocusTimerWidget
          focus={focus}
          focusTarget={focusTarget}
          openTaskOptions={openTaskOptions}
          onSelectFocusTarget={onSelectFocusTarget}
          onCompleteFocusedTask={onCompleteFocusedTask}
        />
      </section>

      {/* Upcoming Deadlines Card */}
      <section className="atelier-surface rounded-[24px] p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
            Up Next
          </h2>
          <Calendar className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
        </div>

        {upcoming.length === 0 ? (
          <p className="mt-3 text-xs leading-relaxed text-ink-muted dark:text-[#8E877E]">
            No upcoming due dates scheduled. Add dates to tasks to surface them
            here.
          </p>
        ) : (
          <ul role="list" className="mt-3.5 space-y-2.5">
            {upcoming.map(({ item, listTitle, listColor, status }) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectList(item.listId)}
                  className={`group flex w-full flex-col rounded-xl border p-2.5 text-left transition-all ${
                    item.listId === activeListId
                      ? "border-stone-900/10 bg-paper/90 dark:border-white/10 dark:bg-white/[0.06]"
                      : "border-transparent hover:border-stone-900/[0.07] hover:bg-paper/60 dark:hover:border-white/[0.07] dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <span className="line-clamp-1 text-xs font-medium text-ink group-hover:text-ember-600 dark:text-[#F5F1E8] dark:group-hover:text-ember-300">
                    {item.title}
                  </span>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[10.5px] text-ink-muted dark:text-[#8E877E]">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: listColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{listTitle}</span>
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-semibold ${
                        status === "overdue"
                          ? "text-ember-600 dark:text-ember-400"
                          : status === "today"
                            ? "text-amber-700 dark:text-amber-300"
                            : "text-ink-muted dark:text-[#8E877E]"
                      }`}
                    >
                      {status === "overdue" && (
                        <AlertCircle
                          className="h-2.5 w-2.5"
                          aria-hidden="true"
                        />
                      )}
                      {formatDueDateLabel(item.dueDate)}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Collection Load Breakdown */}
      {lists.length > 0 && (
        <section className="atelier-surface rounded-[24px] p-5">
          <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
            Workload Mix
          </h2>
          <div className="mt-3.5 space-y-3">
            {lists.map((list) => {
              const openCount = list.items.filter((i) => !i.isDone).length;
              const pct =
                totalOpen > 0 ? Math.round((openCount / totalOpen) * 100) : 0;
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => onSelectList(list.id)}
                  className="group block w-full text-left"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-ink-soft transition-colors group-hover:text-ink dark:text-[#B5AEA4] dark:group-hover:text-white">
                      {list.title}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted dark:text-[#8E877E]">
                      {openCount}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.06] dark:bg-white/[0.07]">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${openCount === 0 ? 0 : Math.max(pct, 6)}%`,
                        backgroundColor: list.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Subtle Keyboard Shortcuts Card */}
      <section className="atelier-surface rounded-[24px] p-4">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
          <Command className="h-3 w-3" aria-hidden="true" />
          Shortcuts
        </div>
        <dl className="mt-2.5 space-y-1.5 text-[11px] text-ink-soft dark:text-[#9C958B]">
          <div className="flex items-center justify-between">
            <dt>Command palette</dt>
            <dd>
              <kbd className="rounded-md border border-stone-900/15 bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2]">
                Ctrl K
              </kbd>
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt>Quick capture</dt>
            <dd>
              <kbd className="rounded-md border border-stone-900/15 bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2]">
                /
              </kbd>
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt>Cancel edit / modal</dt>
            <dd>
              <kbd className="rounded-md border border-stone-900/15 bg-paper px-1.5 py-0.5 font-mono text-[10px] text-ink dark:border-white/15 dark:bg-white/[0.05] dark:text-[#FAF7F2]">
                Esc
              </kbd>
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
}
