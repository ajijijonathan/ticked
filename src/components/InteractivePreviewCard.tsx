"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  CalendarClock,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { TickedLogo } from "./TickedLogo";

interface DemoTask {
  id: string;
  title: string;
  done: boolean;
  due?: string;
  custom?: boolean;
}

const INITIAL_DEMO_TASKS: DemoTask[] = [
  {
    id: "demo-1",
    title: "Finalize Q4 product roadmap",
    done: true,
  },
  {
    id: "demo-2",
    title: "Review design polish & mobile flow",
    done: true,
  },
  {
    id: "demo-3",
    title: "Book evening studio session",
    done: false,
    due: "Today",
  },
];

const MAX_DEMO_TASKS = 5;

interface InteractivePreviewCardProps {
  showOnMobile?: boolean;
  compactWrapper?: boolean;
}

/**
 * Interactive "Try Ticking One" mini-workspace preview on the auth & landing pages.
 * Visitors can click checkboxes (with crisp stroke-draw, ripple burst, and optional
 * whisper-soft harmonic chime) and even add a quick sample task before signing up.
 */
export function InteractivePreviewCard({
  showOnMobile = false,
  compactWrapper = false,
}: InteractivePreviewCardProps = {}) {
  const [tasks, setTasks] = useState<DemoTask[]>(INITIAL_DEMO_TASKS);
  const [justTickedId, setJustTickedId] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playSoftTickChime = useCallback(
    (isAllClear: boolean) => {
      if (!soundEnabled) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;

        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          void ctx.resume();
        }

        const now = ctx.currentTime;
        const notes = isAllClear ? [587.33, 880, 1174.66] : [659.25, 987.77];

        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.065);

          gain.gain.setValueAtTime(0.0001, now + idx * 0.065);
          gain.gain.exponentialRampToValueAtTime(
            0.045,
            now + idx * 0.065 + 0.015
          );
          gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + idx * 0.065 + 0.24
          );

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.065);
          osc.stop(now + idx * 0.065 + 0.26);
        });
      } catch {
        // Silently skip audio if blocked by browser autoplay policy
      }
    },
    [soundEnabled]
  );

  const toggleTask = (id: string) => {
    setHasInteracted(true);
    setTasks((prev) => {
      let tickedNow = false;
      const next = prev.map((t) => {
        if (t.id !== id) return t;
        tickedNow = !t.done;
        return { ...t, done: !t.done };
      });

      if (tickedNow) {
        setJustTickedId(id);
        const allDone = next.length > 0 && next.every((t) => t.done);
        playSoftTickChime(allDone);
        window.setTimeout(() => {
          setJustTickedId((curr) => (curr === id ? null : curr));
        }, 620);
      }
      return next;
    });
  };

  const handleAddDemoTask = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleaned = draftTitle.trim();
    if (!cleaned || tasks.length >= MAX_DEMO_TASKS) return;

    setHasInteracted(true);
    setTasks((prev) => [
      ...prev,
      {
        id: `demo-custom-${Date.now()}`,
        title: cleaned,
        done: false,
        due: "Today",
        custom: true,
      },
    ]);
    setDraftTitle("");
  };

  const removeCustomTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const resetDemo = () => {
    setTasks(INITIAL_DEMO_TASKS);
    setJustTickedId(null);
    setHasInteracted(false);
    setDraftTitle("");
  };

  const completedCount = tasks.filter((t) => t.done).length;
  const allComplete = tasks.length > 0 && completedCount === tasks.length;

  return (
    <div
      className={`${compactWrapper ? "" : "mt-8"} ${
        showOnMobile ? "block" : "hidden lg:block"
      } max-w-lg animate-rise-in`}
      style={{ animationDelay: "220ms" }}
    >
      <div className="atelier-surface rounded-[26px] p-5 shadow-atelier-md transition-shadow duration-500 hover:shadow-atelier-lg">
        {/* Preview Card Header */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-900/[0.08] pb-3.5 dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <TickedLogo size="sm" />
            <div>
              <p className="text-sm font-semibold text-ink dark:text-[#FAF7F2]">
                Today&apos;s Focus
              </p>
              <p className="text-xs text-ink-muted dark:text-[#8E877E]">
                {allComplete && hasInteracted
                  ? "All clear — sign in to save yours"
                  : hasInteracted
                    ? "Feels calm, right? Try another"
                    : "Interactive preview · try ticking one"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={
                soundEnabled ? "Mute preview chime" : "Enable preview chime"
              }
              title={
                soundEnabled ? "Mute preview chime" : "Enable preview chime"
              }
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {hasInteracted && (
              <button
                type="button"
                onClick={resetDemo}
                aria-label="Reset interactive preview"
                title="Reset preview"
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <span
              className={`rounded-full px-3 py-1 font-mono text-xs font-semibold tabular-nums transition-colors duration-300 ${
                allComplete
                  ? "bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400"
                  : "bg-ember-500/[0.12] text-ember-700 dark:bg-ember-400/15 dark:text-ember-300"
              }`}
            >
              {completedCount} / {tasks.length} ticked
            </span>
          </div>
        </div>

        {/* Interactive Sample Tasks */}
        <ul className="mt-3.5 space-y-2">
          {tasks.map((task) => {
            const isBursting = justTickedId === task.id && task.done;
            return (
              <li
                key={task.id}
                className="group flex items-center justify-between gap-2 rounded-2xl border border-stone-900/[0.06] bg-paper/75 px-3.5 py-2.5 transition-all duration-200 hover:-translate-y-[1px] hover:border-ember-500/30 hover:bg-paper-elevated dark:border-white/[0.06] dark:bg-white/[0.03] dark:hover:border-ember-400/30 dark:hover:bg-white/[0.05]"
              >
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  aria-pressed={task.done}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none"
                >
                  <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                    {isBursting && (
                      <span className="animate-ring-burst absolute inset-0 rounded-full border-2 border-ember-500/75" />
                    )}
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-200 ${
                        task.done
                          ? "scale-100 border-ember-500 bg-ember-500 text-white shadow-[0_2px_8px_rgba(217,93,57,0.35)]"
                          : "scale-95 border-stone-900/25 bg-transparent group-hover:border-ember-500/60 dark:border-white/25 dark:group-hover:border-ember-400/60"
                      }`}
                    >
                      {task.done && (
                        <svg
                          viewBox="0 0 16 16"
                          fill="none"
                          className="h-3 w-3"
                        >
                          <path
                            d="M3.5 8.5L6.5 11.5L12.5 4.5"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray="24"
                            className="animate-check-draw"
                          />
                        </svg>
                      )}
                    </span>
                  </span>
                  <span
                    className={`truncate text-sm font-medium transition-colors duration-200 ${
                      task.done
                        ? "text-ink-muted line-through dark:text-[#7E786F]"
                        : "text-ink dark:text-[#FAF7F2]"
                    }`}
                  >
                    {task.title}
                  </span>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  {task.due && !task.done ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      <CalendarClock className="h-3 w-3" aria-hidden="true" />
                      {task.due}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-ink-muted dark:text-[#7E786F]">
                      {task.done ? "Done" : "Open"}
                    </span>
                  )}

                  {task.custom && (
                    <button
                      type="button"
                      onClick={() => removeCustomTask(task.id)}
                      aria-label={`Remove ${task.title}`}
                      className="rounded-md p-0.5 text-ink-muted opacity-0 transition-opacity hover:text-rose-600 group-hover:opacity-100 focus:opacity-100 dark:hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {/* Mini Quick-Capture Input */}
        {tasks.length < MAX_DEMO_TASKS && (
          <form
            onSubmit={handleAddDemoTask}
            className="mt-3 flex items-center gap-2 rounded-2xl border border-dashed border-stone-900/15 bg-paper/50 px-3 py-1.5 transition-colors focus-within:border-ember-500/55 focus-within:bg-paper-elevated dark:border-white/15 dark:bg-white/[0.02] dark:focus-within:border-ember-400/55 dark:focus-within:bg-white/[0.04]"
          >
            <Plus
              className="h-3.5 w-3.5 shrink-0 text-ember-500 dark:text-ember-400"
              aria-hidden="true"
            />
            <label htmlFor="preview-quick-task" className="sr-only">
              Try adding a sample task
            </label>
            <input
              id="preview-quick-task"
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Try adding a task and press Enter..."
              maxLength={64}
              className="w-full bg-transparent py-1 text-xs font-medium text-ink placeholder-ink-muted focus:outline-none dark:text-[#FAF7F2] dark:placeholder-[#7A746B]"
            />
            {draftTitle.trim().length > 0 && (
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-ember-500 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-ember-600"
              >
                Add
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
