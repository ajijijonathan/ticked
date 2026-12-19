"use client";

import React, { useMemo } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FolderPlus,
  Plus,
} from "lucide-react";
import { formatDueDateLabel, getDueStatus } from "@/lib/dates";
import type { ItemDTO, ListWithItemsDTO } from "@/lib/types";
import { RadialProgress } from "./RadialProgress";

interface DashboardOverviewProps {
  firstName: string;
  greeting: string;
  dateStamp: string;
  lists: ListWithItemsDTO[];
  onSelectList: (listId: string) => void;
  onToggleDone: (item: ItemDTO) => Promise<void>;
  onQuickCreateList: () => void;
}

export function DashboardOverview({
  firstName,
  greeting,
  dateStamp,
  lists,
  onSelectList,
  onToggleDone,
  onQuickCreateList,
}: DashboardOverviewProps) {
  const stats = useMemo(() => {
    let total = 0;
    let open = 0;
    let done = 0;
    let overdue = 0;
    let dueToday = 0;

    const urgentItems: Array<{
      item: ItemDTO;
      listTitle: string;
      listColor: string;
      status: "overdue" | "today";
    }> = [];

    for (const list of lists) {
      for (const item of list.items) {
        total += 1;
        if (item.isDone) {
          done += 1;
        } else {
          open += 1;
          const due = getDueStatus(item.dueDate, false);
          if (due === "overdue") {
            overdue += 1;
            urgentItems.push({
              item,
              listTitle: list.title,
              listColor: list.color,
              status: "overdue",
            });
          } else if (due === "today") {
            dueToday += 1;
            urgentItems.push({
              item,
              listTitle: list.title,
              listColor: list.color,
              status: "today",
            });
          }
        }
      }
    }

    // Overdue first, then due today
    urgentItems.sort((a, b) => {
      if (a.status !== b.status) return a.status === "overdue" ? -1 : 1;
      return (a.item.dueDate ?? "").localeCompare(b.item.dueDate ?? "");
    });

    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    return { total, open, done, overdue, dueToday, pct, urgentItems };
  }, [lists]);

  return (
    <div className="space-y-6">
      {/* Editorial Hero Banner */}
      <section
        aria-label="Dashboard summary"
        className="atelier-surface relative overflow-hidden rounded-[28px] p-6 sm:p-8 animate-rise-in"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-ember-500/[0.12] blur-3xl dark:bg-ember-500/[0.16]"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-ink-muted dark:text-[#8E877E]">
              {dateStamp || "Today"} · Workspace Overview
            </p>
            <h1 className="mt-2 text-2xl font-semibold leading-[1.15] tracking-[-0.03em] text-ink sm:text-[2.1rem] dark:text-[#FAF7F2]">
              {greeting}, {firstName}.{" "}
              <span className="block sm:inline">
                <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                  {stats.open === 0
                    ? "Everything is clear."
                    : stats.overdue > 0
                      ? `${stats.overdue} item${stats.overdue === 1 ? "" : "s"} need attention.`
                      : "Steady momentum today."}
                </em>
              </span>
            </h1>
            <p className="mt-2.5 max-w-xl text-sm text-ink-soft dark:text-[#A39C92]">
              You have{" "}
              <strong className="font-semibold text-ink dark:text-[#FAF7F2]">
                {stats.open} open {stats.open === 1 ? "task" : "tasks"}
              </strong>{" "}
              across{" "}
              <strong className="font-semibold text-ink dark:text-[#FAF7F2]">
                {lists.length} {lists.length === 1 ? "collection" : "collections"}
              </strong>
              . Click any task to check it off or jump straight into a collection.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4 self-start rounded-2xl border border-stone-900/[0.07] bg-paper/75 px-4 py-3 sm:self-center dark:border-white/[0.07] dark:bg-white/[0.03]">
            <RadialProgress
              percentage={stats.pct}
              size={64}
              strokeWidth={5}
              color="#D95D39"
              label="Workspace overall completion"
            />
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                Completion
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-ink dark:text-[#FAF7F2]">
                {stats.done} / {stats.total}
              </p>
              <p className="text-[11px] text-ink-muted dark:text-[#8E877E]">
                tasks finished
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Bento KPI Strip */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {/* Active Load */}
        <div
          style={{ animationDelay: "50ms" }}
          className="atelier-surface rounded-[24px] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-atelier-md animate-rise-in"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              Active Load
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-stone-900/[0.06] text-ink dark:bg-white/[0.07] dark:text-[#FAF7F2]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] tabular-nums text-ink dark:text-[#FAF7F2]">
            {stats.open}
          </p>
          <p className="mt-1 text-xs text-ink-soft dark:text-[#9C958B]">
            Open {stats.open === 1 ? "task" : "tasks"} waiting in queue
          </p>
        </div>

        {/* Attention Needed */}
        <div
          style={{ animationDelay: "90ms" }}
          className={`atelier-surface rounded-[24px] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-atelier-md animate-rise-in ${
            stats.overdue > 0
              ? "border-ember-500/30 dark:border-ember-400/30"
              : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              Needs Attention
            </span>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-xl ${
                stats.overdue > 0
                  ? "bg-ember-500/15 text-ember-600 dark:text-ember-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] tabular-nums text-ink dark:text-[#FAF7F2]">
            {stats.overdue + stats.dueToday}
          </p>
          <p className="mt-1 font-mono text-[11px] text-ink-soft dark:text-[#9C958B]">
            <span className="text-ember-600 dark:text-ember-400">
              {stats.overdue} overdue
            </span>{" "}
            · {stats.dueToday} due today
          </p>
        </div>

        {/* Completed Momentum */}
        <div
          style={{ animationDelay: "130ms" }}
          className="atelier-surface rounded-[24px] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-atelier-md animate-rise-in"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              Momentum
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sage-500/15 text-sage-500 dark:text-sage-400">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-[-0.03em] tabular-nums text-ink dark:text-[#FAF7F2]">
            {stats.done}
          </p>
          {/* Multi-collection proportion bar */}
          <div className="mt-2.5 flex h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.07] dark:bg-white/[0.08]">
            {lists.map((list) => {
              const listDone = list.items.filter((i) => i.isDone).length;
              if (listDone === 0 || stats.total === 0) return null;
              const widthPct = (listDone / stats.total) * 100;
              return (
                <div
                  key={list.id}
                  style={{
                    width: `${widthPct}%`,
                    backgroundColor: list.color,
                  }}
                  title={`${list.title}: ${listDone} done`}
                  className="h-full transition-all duration-500"
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* Priority Deadlines Card (if any overdue or due today) */}
      {stats.urgentItems.length > 0 && (
        <section
          aria-label="Priority deadlines"
          style={{ animationDelay: "150ms" }}
          className="atelier-surface rounded-[26px] p-5 sm:p-6 animate-rise-in"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
                Immediate Focus
              </p>
              <h2 className="mt-0.5 text-base font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                Overdue &amp; Due Today
              </h2>
            </div>
            <span className="rounded-full bg-ember-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-ember-700 dark:text-ember-300">
              {stats.urgentItems.length}
            </span>
          </div>

          <ul role="list" className="mt-4 divide-y divide-stone-900/[0.06] dark:divide-white/[0.06]">
            {stats.urgentItems.slice(0, 5).map(({ item, listTitle, listColor, status }) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.isDone}
                    aria-label={`Mark "${item.title}" as done`}
                    onClick={() => void onToggleDone(item)}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.75px] border-stone-400/70 bg-paper-elevated transition-all hover:border-ember-500 hover:bg-ember-500/10 dark:border-white/25 dark:bg-white/[0.03] dark:hover:border-ember-400"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink dark:text-[#F5F1E8]">
                      {item.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectList(item.listId)}
                      className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-ink-muted transition-colors hover:text-ink dark:text-[#8E877E] dark:hover:text-white"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: listColor }}
                        aria-hidden="true"
                      />
                      {listTitle}
                    </button>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                    status === "overdue"
                      ? "bg-ember-500/15 text-ember-700 dark:bg-ember-500/20 dark:text-ember-300"
                      : "bg-amber-500/15 text-amber-800 dark:bg-amber-400/20 dark:text-amber-300"
                  }`}
                >
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {status === "overdue"
                    ? `Overdue · ${formatDueDateLabel(item.dueDate)}`
                    : "Today"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Collections Bento Grid */}
      <section aria-label="Your collections">
        <div className="mb-3.5 flex items-center justify-between px-1">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
            Collections ({lists.length})
          </h2>
          <button
            type="button"
            onClick={onQuickCreateList}
            className="inline-flex items-center gap-1 text-xs font-semibold text-ember-600 transition-colors hover:text-ember-700 dark:text-ember-400 dark:hover:text-ember-300"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New collection
          </button>
        </div>

        {lists.length === 0 ? (
          <div className="atelier-surface rounded-[26px] p-10 text-center">
            <FolderPlus
              className="mx-auto h-8 w-8 text-ink-muted"
              aria-hidden="true"
            />
            <h3 className="mt-3 text-base font-semibold text-ink dark:text-[#FAF7F2]">
              No collections yet
            </h3>
            <p className="mt-1 text-xs text-ink-soft dark:text-[#9C958B]">
              Create your first collection to start organizing tasks.
            </p>
            <button
              type="button"
              onClick={onQuickCreateList}
              className="btn-ink mt-5 gap-1.5 px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create first collection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {lists.map((list, index) => {
              const openItems = list.items.filter((i) => !i.isDone);
              const doneCount = list.items.length - openItems.length;
              const pct =
                list.items.length > 0
                  ? Math.round((doneCount / list.items.length) * 100)
                  : 0;
              const overdueCount = openItems.filter(
                (i) => getDueStatus(i.dueDate, false) === "overdue"
              ).length;

              return (
                <article
                  key={list.id}
                  style={{ animationDelay: `${160 + index * 45}ms` }}
                  className="atelier-surface group relative flex flex-col justify-between overflow-hidden rounded-[24px] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-900/[0.15] hover:shadow-atelier-md animate-rise-in dark:hover:border-white/[0.16]"
                >
                  {/* Soft Corner Color Glow */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-[0.12] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.22] dark:opacity-[0.18]"
                    style={{ backgroundColor: list.color }}
                  />

                  <div className="relative">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectList(list.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{
                            backgroundColor: list.color,
                            boxShadow: `0 0 12px ${list.color}88`,
                          }}
                          aria-hidden="true"
                        />
                        <h3 className="truncate text-base font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-ember-600 dark:text-[#FAF7F2] dark:group-hover:text-ember-300">
                          {list.title}
                        </h3>
                      </button>

                      <RadialProgress
                        percentage={pct}
                        size={42}
                        strokeWidth={3.5}
                        color={list.color}
                        label={`${list.title} completion`}
                      />
                    </div>

                    {/* Preview Top 3 Open Tasks (Interactive checkboxes right inside the Bento card!) */}
                    <div className="mt-4 min-h-[82px]">
                      {openItems.length === 0 ? (
                        <div className="flex items-center gap-2 rounded-xl bg-sage-500/[0.08] px-3 py-2.5 text-xs font-medium text-sage-500 dark:text-sage-400">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {list.items.length === 0
                            ? "Empty collection — ready for tasks"
                            : "All tasks in this collection are complete"}
                        </div>
                      ) : (
                        <ul role="list" className="space-y-2">
                          {openItems.slice(0, 3).map((item) => {
                            const isOverdue =
                              getDueStatus(item.dueDate, false) === "overdue";
                            return (
                              <li
                                key={item.id}
                                className="flex items-center gap-2.5 text-xs"
                              >
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={false}
                                  aria-label={`Mark "${item.title}" as done`}
                                  onClick={() => void onToggleDone(item)}
                                  className="h-4 w-4 shrink-0 rounded-full border-[1.5px] border-stone-400/70 transition-colors hover:border-ember-500 dark:border-white/25 dark:hover:border-ember-400"
                                />
                                <span className="flex-1 truncate text-ink dark:text-[#E5DFD5]">
                                  {item.title}
                                </span>
                                {isOverdue && (
                                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ember-500" />
                                )}
                              </li>
                            );
                          })}
                          {openItems.length > 3 && (
                            <li className="pl-6 font-mono text-[10.5px] text-ink-muted dark:text-[#8E877E]">
                              +{openItems.length - 3} more open
                            </li>
                          )}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="relative mt-4 flex items-center justify-between border-t border-stone-900/[0.06] pt-3 dark:border-white/[0.06]">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted dark:text-[#8E877E]">
                      <span className="tabular-nums">
                        {openItems.length} open
                      </span>
                      {overdueCount > 0 && (
                        <span className="text-ember-600 dark:text-ember-400">
                          · {overdueCount} overdue
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectList(list.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink transition-colors hover:text-ember-600 dark:text-[#E5DFD5] dark:hover:text-ember-300"
                    >
                      Open
                      <ArrowUpRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
