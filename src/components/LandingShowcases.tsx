"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  CloudRain,
  Flag,
  Flame,
  ListChecks,
  PanelRight,
  Repeat,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Sunset,
  Timer,
  Volume2,
  Waves,
} from "lucide-react";
import {
  AmbientSoundscapeEngine,
  type SoundscapeMode,
} from "@/lib/ambientAudio";
import { parseNaturalTask } from "@/lib/naturalTaskParser";

/* -------------------------------------------------------------------------- */
/* 1. Interactive Studio Preview Frame (My Day / Task Inspector / Shutdown)   */
/* -------------------------------------------------------------------------- */

type ShowcaseTab = "my-day" | "inspector" | "shutdown";

const INITIAL_MY_DAY = [
  {
    id: "md-1",
    title: "Finalize Q2 product roadmap deck",
    list: "Studio & Work",
    color: "#d95d39",
    due: "Due Today",
    priority: "high" as const,
    subtasks: "2/3",
    done: false,
  },
  {
    id: "md-2",
    title: "Reply to partnership inquiry email",
    list: "Studio & Work",
    color: "#d95d39",
    due: "Overdue · Yesterday",
    priority: "medium" as const,
    subtasks: null,
    done: false,
  },
  {
    id: "md-3",
    title: "30-minute evening walk without phone",
    list: "Personal",
    color: "#2e7d63",
    due: "Daily · Today",
    priority: "medium" as const,
    subtasks: null,
    done: true,
  },
];

const INITIAL_CHECKLIST = [
  { id: "ck-1", label: "Pull updated active user numbers", done: true },
  { id: "ck-2", label: "Add 2-minute live walkthrough slide", done: true },
  { id: "ck-3", label: "Share preview link with design team", done: false },
];

export function StudioShowcaseFrame() {
  const [tab, setTab] = useState<ShowcaseTab>("my-day");
  const [myDayTasks, setMyDayTasks] = useState(INITIAL_MY_DAY);
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);
  const [rolledOver, setRolledOver] = useState(false);

  const toggleMyDay = (id: string) => {
    setMyDayTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const toggleCheck = (id: string) => {
    setChecklist((prev) =>
      prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c))
    );
  };

  const doneChecks = checklist.filter((c) => c.done).length;
  const checkPct = Math.round((doneChecks / checklist.length) * 100);

  return (
    <div className="atelier-surface overflow-hidden rounded-[28px] shadow-atelier-lg">
      {/* Studio Browser Chrome + Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-900/[0.08] bg-paper/75 px-5 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-ember-500/75"
          />
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-amber-500/70"
          />
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-sage-500/70"
          />
          <span className="ml-2 hidden font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted sm:inline dark:text-[#8E877E]">
            ticked · interactive preview
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Preview workspace views"
          className="inline-flex rounded-xl border border-stone-900/[0.08] bg-stone-900/[0.05] p-1 dark:border-white/[0.08] dark:bg-white/[0.04]"
        >
          {(
            [
              { id: "my-day", label: "My Day", icon: Sun },
              { id: "inspector", label: "Task Inspector", icon: PanelRight },
              { id: "shutdown", label: "Evening Shutdown", icon: Sunset },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-paper-elevated text-ink shadow-atelier-xs dark:bg-[#262320] dark:text-[#FAF7F2]"
                    : "text-ink-soft hover:text-ink dark:text-[#9C958B] dark:hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Preview Body */}
      <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[210px_1fr]">
        {/* Decorative Mini Sidebar (Desktop) */}
        <div className="hidden flex-col justify-between rounded-2xl border border-stone-900/[0.07] bg-paper/70 p-4 lg:flex dark:border-white/[0.07] dark:bg-white/[0.025]">
          <div className="space-y-4">
            <div>
              <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#7E786F]">
                Views
              </p>
              <div className="mt-2 space-y-1 text-xs">
                <div
                  className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 font-semibold ${
                    tab === "my-day"
                      ? "bg-ember-500/15 text-ember-700 dark:bg-ember-400/15 dark:text-ember-300"
                      : "text-ink-soft dark:text-[#A39C92]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                    My Day
                  </span>
                  <span className="font-mono text-[10px]">
                    {myDayTasks.filter((t) => !t.done).length}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl px-2.5 py-1.5 text-ink-soft dark:text-[#A39C92]">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Upcoming
                  </span>
                  <span className="font-mono text-[10px]">5</span>
                </div>
              </div>
            </div>

            <div>
              <p className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#7E786F]">
                Collections
              </p>
              <div className="mt-2 space-y-1.5 text-xs text-ink-soft dark:text-[#B5AEA4]">
                {[
                  { name: "Studio & Work", color: "#d95d39", count: 3 },
                  { name: "Personal", color: "#2e7d63", count: 2 },
                  { name: "Weekend Reset", color: "#d98a1c", count: 2 },
                ].map((c) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between px-2 py-1"
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {c.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-stone-900/[0.07] bg-paper-elevated/90 p-3 dark:border-white/[0.07] dark:bg-white/[0.03]">
            <p className="inline-flex items-center gap-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-sage-500 dark:text-sage-400">
              <Timer className="h-3 w-3" aria-hidden="true" />
              Focus Studio
            </p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink dark:text-[#FAF7F2]">
              25:00
            </p>
            <p className="text-[10.5px] text-ink-muted dark:text-[#8E877E]">
              Rain · Brown · Fire
            </p>
          </div>
        </div>

        {/* Active Interactive Tab Canvas */}
        <div className="min-h-[290px]">
          {tab === "my-day" && (
            <div className="space-y-3.5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
                    Smart Queue · Cross-Collection
                  </p>
                  <h3 className="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                    My Day
                  </h3>
                </div>
                <span className="rounded-full border border-stone-900/10 bg-paper px-3 py-1 font-mono text-[11px] font-semibold text-ink-soft dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3]">
                  Tap any checkbox to try
                </span>
              </div>

              <ul className="space-y-2.5">
                {myDayTasks.map((task) => (
                  <li
                    key={task.id}
                    className={`flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 transition-all ${
                      task.done
                        ? "border-stone-900/[0.06] bg-paper/50 opacity-70 dark:border-white/[0.06] dark:bg-white/[0.02]"
                        : task.due.startsWith("Overdue")
                          ? "border-ember-500/25 bg-ember-500/[0.06] dark:border-ember-400/25 dark:bg-ember-500/[0.1]"
                          : "border-stone-900/[0.08] bg-paper-elevated dark:border-white/[0.08] dark:bg-white/[0.04]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleMyDay(task.id)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span
                        style={
                          task.done
                            ? {
                                backgroundColor: task.color,
                                borderColor: task.color,
                              }
                            : undefined
                        }
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                          task.done
                            ? "text-white"
                            : "border-stone-400/70 bg-paper-elevated dark:border-white/25 dark:bg-transparent"
                        }`}
                      >
                        {task.done && (
                          <Check className="h-3 w-3 stroke-[2.8]" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            task.done
                              ? "text-ink-muted line-through dark:text-[#6E6860]"
                              : "text-ink dark:text-[#FAF7F2]"
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-[10.5px] font-medium text-ink-soft dark:bg-white/[0.07] dark:text-[#C4BDB3]">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: task.color }}
                            />
                            {task.list}
                          </span>
                          {task.priority === "high" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-rose-700 dark:text-rose-300">
                              <Flag className="h-2.5 w-2.5" />
                              High
                            </span>
                          )}
                          {task.subtasks && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2 py-0.5 font-mono text-[10px] font-semibold text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                              <ListChecks className="h-2.5 w-2.5" />
                              {task.subtasks}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                        task.due.startsWith("Overdue") && !task.done
                          ? "bg-ember-500/15 text-ember-700 dark:text-ember-300"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      }`}
                    >
                      {task.due}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "inspector" && (
            <div className="space-y-4 rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-5 animate-fade-in dark:border-white/[0.08] dark:bg-white/[0.03]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-ember-500" />
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-soft dark:text-[#C4BDB3]">
                    Studio &amp; Work · Task Inspector
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-semibold">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-amber-800 dark:text-amber-300">
                    <Calendar className="h-2.5 w-2.5" />
                    Today
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-rose-700 dark:text-rose-300">
                    <Flag className="h-2.5 w-2.5" />
                    High
                  </span>
                </div>
              </div>

              <h3 className="text-base font-semibold text-ink dark:text-[#FAF7F2]">
                Finalize Q2 product roadmap deck
              </h3>

              <div className="rounded-xl border border-stone-900/[0.08] bg-paper-elevated px-3.5 py-3 text-xs leading-relaxed text-ink-soft dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C4BDB3]">
                <p className="mb-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                  Multi-line notes
                </p>
                <p className="whitespace-pre-line">
                  {`Key slides to tighten before Friday's review:\n• Q2 focus metrics & retention goals\n• Design polish milestones & owner sign-offs`}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10.5px]">
                  <span className="font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                    Checklist (click to toggle)
                  </span>
                  <span className="font-semibold text-ink dark:text-[#FAF7F2]">
                    {doneChecks}/{checklist.length} · {checkPct}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.08] dark:bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-ember-500 transition-all duration-300"
                    style={{ width: `${checkPct}%` }}
                  />
                </div>
                <ul className="space-y-1.5 pt-1">
                  {checklist.map((step) => (
                    <li key={step.id}>
                      <button
                        type="button"
                        onClick={() => toggleCheck(step.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-stone-900/[0.06] bg-paper-elevated px-3 py-2 text-left text-xs transition-colors hover:border-ember-500/35 dark:border-white/[0.06] dark:bg-white/[0.03]"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            step.done
                              ? "border-ember-500 bg-ember-500 text-white"
                              : "border-stone-400/70 dark:border-white/25"
                          }`}
                        >
                          {step.done && (
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          )}
                        </span>
                        <span
                          className={
                            step.done
                              ? "text-ink-muted line-through dark:text-[#6E6860]"
                              : "text-ink dark:text-[#F5F1E8]"
                          }
                        >
                          {step.label}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {tab === "shutdown" && (
            <div className="flex h-full flex-col justify-between space-y-5 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/[0.09] via-paper/80 to-paper/80 p-5 animate-fade-in dark:border-amber-400/20 dark:from-amber-400/10 dark:via-white/[0.03] dark:to-white/[0.02]">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-amber-800 dark:text-amber-300">
                    <Sunset className="h-3.5 w-3.5" aria-hidden="true" />
                    Evening Shutdown Ritual
                  </span>
                  <span className="rounded-full bg-sage-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-sage-500 dark:text-sage-400">
                    4-day streak
                  </span>
                </div>

                <h3 className="text-xl font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]">
                  {rolledOver
                    ? "Tomorrow is set. Rest easy tonight."
                    : "You ticked 4 tasks today."}
                </h3>

                <p className="text-xs leading-relaxed text-ink-soft dark:text-[#C4BDB3]">
                  {rolledOver
                    ? "Both unfinished items were rescheduled cleanly to tomorrow morning. Your day is closed with zero lingering clutter."
                    : "Close your workspace intentionally. Review what moved forward, then roll unfinished tasks to tomorrow in one calm click."}
                </p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-stone-900/[0.08] bg-paper-elevated/90 p-3 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted dark:text-[#8E877E]">
                      Finished Today
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-semibold text-sage-500 dark:text-sage-400">
                      <CheckCircle2 className="h-4 w-4" />4 wins
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-900/[0.08] bg-paper-elevated/90 p-3 dark:border-white/[0.08] dark:bg-white/[0.04]">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-muted dark:text-[#8E877E]">
                      Remaining
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-xl font-semibold text-ink dark:text-[#FAF7F2]">
                      {rolledOver ? (
                        <span className="text-sage-500 dark:text-sage-400">
                          0 open
                        </span>
                      ) : (
                        <>
                          <AlertCircle className="h-4 w-4 text-ember-500" />2
                          tasks
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-900/[0.08] pt-4 dark:border-white/[0.08]">
                {rolledOver ? (
                  <button
                    type="button"
                    onClick={() => setRolledOver(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/15 bg-paper-elevated px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-ember-500/40 dark:border-white/15 dark:bg-white/[0.06] dark:text-[#FAF7F2]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Replay preview
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRolledOver(true)}
                    className="btn-ink gap-1.5 px-4 py-2 text-xs"
                  >
                    <span>Roll 2 unfinished tasks to tomorrow</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <Link
                  href="/demo"
                  className="text-xs font-semibold text-ember-600 hover:underline dark:text-ember-400"
                >
                  Try in live demo →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Live Natural-Language Capture Bento Card                                */
/* -------------------------------------------------------------------------- */

const CAPTURE_SAMPLES = [
  "Submit pitch deck tomorrow !high",
  "Weekly team review Friday weekly",
  "Renew passport in 3 days !low",
];

export function LiveCaptureBentoCard() {
  const [text, setText] = useState(CAPTURE_SAMPLES[0]);
  const parsed = useMemo(() => parseNaturalTask(text), [text]);

  return (
    <article className="atelier-surface flex flex-col justify-between rounded-[26px] p-6 sm:p-7">
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
            Interactive · Natural Capture
          </span>
        </div>

        <h3 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-ink sm:text-xl dark:text-[#FAF7F2]">
          Write naturally, organize automatically
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
          Type a due date, priority, or repeat cadence inline — Ticked extracts
          structured fields live as you type, plus spacious multi-line notes
          underneath.
        </p>
      </div>

      <div className="mt-5 rounded-2xl border border-stone-900/10 bg-paper/80 p-4 dark:border-white/10 dark:bg-white/[0.04]">
        <label htmlFor="landing-smart-capture" className="sr-only">
          Try natural-language task capture
        </label>
        <input
          id="landing-smart-capture"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='Try "Ship release notes tomorrow !high weekly"...'
          className="block w-full rounded-xl border border-stone-900/10 bg-paper-elevated px-3.5 py-2.5 text-sm font-medium text-ink placeholder-ink-muted focus:border-ember-500/60 focus:outline-none dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
        />

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
            Live parse:
          </span>
          <span className="rounded-full bg-stone-900/[0.07] px-2.5 py-0.5 text-xs font-semibold text-ink dark:bg-white/10 dark:text-[#FAF7F2]">
            {parsed.cleanTitle || "Task title"}
          </span>
          {parsed.dueDateLabel && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
              <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
              {parsed.dueDateLabel}
            </span>
          )}
          {parsed.priority && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold capitalize text-rose-700 dark:text-rose-300">
              <Flag className="h-2.5 w-2.5" aria-hidden="true" />
              {parsed.priority}
            </span>
          )}
          {parsed.recurrence && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sage-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold capitalize text-sage-500 dark:text-sage-400">
              <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
              {parsed.recurrence}
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-stone-900/[0.06] pt-2.5 dark:border-white/[0.06]">
          {CAPTURE_SAMPLES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setText(sample)}
              className="rounded-lg border border-stone-900/10 bg-paper-elevated px-2.5 py-1 text-[11px] font-medium text-ink-soft transition-colors hover:border-ember-500/40 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#B5AEA4] dark:hover:text-white"
            >
              &ldquo;{sample}&rdquo;
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Playable Ambient Soundscape Sampler (Real Web Audio Preview)            */
/* -------------------------------------------------------------------------- */

const SOUNDSCAPE_OPTIONS: Array<{
  id: Exclude<SoundscapeMode, "off">;
  label: string;
  caption: string;
  icon: typeof CloudRain;
  iconColor: string;
}> = [
  {
    id: "rain",
    label: "Soft Rain",
    caption: "Filtered pink-noise rainfall",
    icon: CloudRain,
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    id: "brown",
    label: "Brown Noise",
    caption: "Deep low-pass focus hum",
    icon: Waves,
    iconColor: "text-sage-500 dark:text-sage-400",
  },
  {
    id: "fireplace",
    label: "Fireplace",
    caption: "Warm hearth & soft crackle",
    icon: Flame,
    iconColor: "text-ember-600 dark:text-ember-400",
  },
];

export function SoundscapeSamplerStrip() {
  const engineRef = useRef<AmbientSoundscapeEngine | null>(null);
  const [mode, setMode] = useState<SoundscapeMode>("off");
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const ensureEngine = () => {
    if (!engineRef.current) {
      engineRef.current = new AmbientSoundscapeEngine();
      engineRef.current.setVolume(volume);
    }
    return engineRef.current;
  };

  const toggleSoundscape = (next: Exclude<SoundscapeMode, "off">) => {
    const engine = ensureEngine();
    const resolved: SoundscapeMode = mode === next ? "off" : next;
    engine.setMode(resolved);
    setMode(resolved);
  };

  const handleStop = () => {
    engineRef.current?.setMode("off");
    setMode("off");
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    engineRef.current?.setVolume(nextVol);
  };

  return (
    <div className="atelier-surface relative overflow-hidden rounded-[28px] p-6 sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-sage-500/15 blur-3xl dark:bg-sage-400/15"
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-lg">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-sage-500 dark:text-sage-400">
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Playable Focus Atmosphere
            </span>
            {mode !== "off" && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sage-500 dark:bg-sage-400/20 dark:text-sage-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage-500 dark:bg-sage-400" />
                Now playing
              </span>
            )}
          </div>
          <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl dark:text-[#FAF7F2]">
            Hear the Focus Studio right here.
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft dark:text-[#A39C92]">
            Tap any soundscape to preview Ticked&rsquo;s built-in Web Audio
            synthesizer — zero downloads, no YouTube tabs, works seamlessly with
            your 25-minute Pomodoro timer.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:min-w-[360px]">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {SOUNDSCAPE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isPlaying = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isPlaying}
                  onClick={() => toggleSoundscape(opt.id)}
                  className={`group flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
                    isPlaying
                      ? "border-ember-500/60 bg-ember-500/[0.1] shadow-atelier-sm dark:border-ember-400/50 dark:bg-ember-400/15"
                      : "border-stone-900/10 bg-paper/80 hover:-translate-y-0.5 hover:border-ember-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-ember-400/40"
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <Icon
                      className={`h-4 w-4 ${opt.iconColor}`}
                      aria-hidden="true"
                    />
                    {isPlaying ? (
                      <span
                        aria-hidden="true"
                        className="flex h-3.5 items-end gap-[2px]"
                      >
                        <span className="h-2 w-[2.5px] animate-pulse rounded-full bg-ember-500" />
                        <span
                          className="h-3.5 w-[2.5px] animate-pulse rounded-full bg-ember-500"
                          style={{ animationDelay: "120ms" }}
                        />
                        <span
                          className="h-2.5 w-[2.5px] animate-pulse rounded-full bg-ember-500"
                          style={{ animationDelay: "240ms" }}
                        />
                      </span>
                    ) : (
                      <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-ink-muted group-hover:text-ember-600 dark:text-[#8E877E] dark:group-hover:text-ember-300">
                        Play
                      </span>
                    )}
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-ink-muted dark:text-[#8E877E]">
                    {opt.caption}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Volume & Stop Controls */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-900/[0.08] bg-paper/70 px-3.5 py-2 dark:border-white/[0.08] dark:bg-white/[0.03]">
            <label
              htmlFor="landing-sound-volume"
              className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted dark:text-[#8E877E]"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Volume
            </label>
            <input
              id="landing-sound-volume"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer accent-ember-500"
            />
            {mode !== "off" && (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-1 rounded-lg bg-stone-900/[0.08] px-2.5 py-1 font-mono text-[10px] font-semibold text-ink transition-colors hover:bg-rose-500/15 hover:text-rose-700 dark:bg-white/10 dark:text-[#FAF7F2] dark:hover:text-rose-300"
              >
                <Square className="h-2.5 w-2.5 fill-current" />
                Stop
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Calm Expandable FAQ Accordion                                           */
/* -------------------------------------------------------------------------- */

const FAQ_ITEMS = [
  {
    q: "Can I try Ticked without creating an account?",
    a: "Yes — click 'Try live demo' anywhere on this page to launch the full workspace immediately. Every change stays privately in your browser's local storage with a 1-click Reset button.",
  },
  {
    q: "How private and secure are my tasks?",
    a: "Every account is strictly isolated on the server with encrypted password hashing (or Google OAuth), signed HttpOnly sessions, and locked-down PostgreSQL Row-Level Security. Nothing is shared unless you explicitly invite someone to a collection.",
  },
  {
    q: "Does Ticked work on mobile and offline?",
    a: "Yes. Ticked is built as an installable Progressive Web App (PWA) with a responsive mobile drawer, mobile Focus Studio sheet, and dark mode that adapts to your device.",
  },
  {
    q: "Can I collaborate on lists with someone else?",
    a: "Yes — once you verify your email, you can share any collection by email as either an Editor (can add and complete tasks) or a Viewer (read-only access).",
  },
  {
    q: "Can I export my tasks if I ever leave?",
    a: "Always. Open Account Settings anytime to download all your collections, multi-line notes, priorities, due dates, and subtasks in Markdown, CSV, or JSON format.",
  },
] as const;

export function LandingFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-stone-900/[0.08] overflow-hidden rounded-[26px] border border-stone-900/[0.08] bg-paper-elevated/85 shadow-atelier-xs backdrop-blur-md dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-obsidian-card/85 dark:shadow-obsidian-card">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-stone-900/[0.025] dark:hover:bg-white/[0.025]"
            >
              <span className="text-sm font-semibold text-ink sm:text-[15px] dark:text-[#FAF7F2]">
                {item.q}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-ember-600 dark:text-ember-400" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="px-6 pb-5 pt-0.5 text-sm leading-relaxed text-ink-soft animate-fade-in dark:text-[#B5AEA4]">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
