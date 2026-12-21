"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  CloudRain,
  Compass,
  Flag,
  Flame,
  FolderPlus,
  ListChecks,
  Loader2,
  PanelRight,
  Repeat,
  Sparkles,
  Sun,
  Sunset,
  Timer,
  Waves,
  X,
} from "lucide-react";
import { parseNaturalTask } from "@/lib/naturalTaskParser";
import { TickedBrand } from "./TickedLogo";

interface OnboardingWalkthroughModalProps {
  open: boolean;
  firstName: string;
  hasLists: boolean;
  onSkipOrFinish: () => void;
  onCreateStarterList: () => Promise<void>;
}

const TOTAL_STEPS = 5;

const SAMPLE_PROMPTS = [
  "Send project brief tomorrow !high",
  "Review weekly budget Friday weekly",
  "Book dentist appointment in 3 days !low",
];

export function OnboardingWalkthroughModal({
  open,
  firstName,
  hasLists,
  onSkipOrFinish,
  onCreateStarterList,
}: OnboardingWalkthroughModalProps) {
  const [step, setStep] = useState(0);
  const [demoInput, setDemoInput] = useState(SAMPLE_PROMPTS[0]);
  const [isCreatingStarter, setIsCreatingStarter] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setDemoInput(SAMPLE_PROMPTS[0]);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === "Escape") {
        e.preventDefault();
        onSkipOrFinish();
        return;
      }
      if (targetTag === "INPUT" || targetTag === "TEXTAREA") return;
      if (e.key === "ArrowRight" && step < TOTAL_STEPS - 1) {
        e.preventDefault();
        setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1));
      } else if (e.key === "ArrowLeft" && step > 0) {
        e.preventDefault();
        setStep((s) => Math.max(0, s - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, step, onSkipOrFinish]);

  const parsedDemo = useMemo(() => parseNaturalTask(demoInput), [demoInput]);

  if (!open) return null;

  const handleStarter = async () => {
    setIsCreatingStarter(true);
    try {
      await onCreateStarterList();
    } finally {
      setIsCreatingStarter(false);
    }
  };

  const progressPct = Math.round(((step + 1) / TOTAL_STEPS) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/65 p-4 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onSkipOrFinish();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="walkthrough-heading"
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-stone-900/10 bg-paper-elevated shadow-atelier-lg animate-rise-in dark:border-white/10 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        {/* Top Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-ember-500/15 blur-3xl dark:bg-ember-500/20"
        />

        {/* Progress Bar */}
        <div className="h-1 w-full bg-stone-900/[0.06] dark:bg-white/[0.06]">
          <div
            className="h-full bg-gradient-to-r from-ember-500 to-amber-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 border-b border-stone-900/[0.08] px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <TickedBrand size="sm" />
            <span className="rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft dark:bg-white/[0.07] dark:text-[#C4BDB3]">
              Step {step + 1} / {TOTAL_STEPS}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSkipOrFinish}
              className="rounded-xl px-2.5 py-1 text-xs font-semibold text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:text-[#9C958B] dark:hover:bg-white/10 dark:hover:text-white"
            >
              Skip tour
            </button>
            <button
              type="button"
              onClick={onSkipOrFinish}
              aria-label="Close walkthrough"
              className="rounded-xl p-1.5 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Step Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-7">
          {step === 0 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Optional 30-Second Walkthrough
                </p>
                <h2
                  id="walkthrough-heading"
                  className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[1.75rem] dark:text-[#FAF7F2]"
                >
                  Welcome to Ticked,{" "}
                  <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                    {firstName}.
                  </em>
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft dark:text-[#B5AEA4]">
                  Want a quick tour of the calm shortcuts that make Ticked feel
                  effortless? You can skip anytime and replay it later from
                  Settings.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    Smart Capture
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-ink-soft dark:text-[#9C958B]">
                    Type natural dates, priorities, and multi-line notes.
                  </p>
                </div>

                <div className="rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    Daily Clarity
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-ink-soft dark:text-[#9C958B]">
                    My Day, Upcoming 7-day view, and slide-over inspector.
                  </p>
                </div>

                <div className="rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-500/15 text-sage-500 dark:bg-sage-400/15 dark:text-sage-400">
                    <Timer className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    Focus Studio
                  </p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-ink-soft dark:text-[#9C958B]">
                    Pomodoro timer, ambient soundscapes &amp; evening wrap-up.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Natural Quick Capture
                </p>
                <h2
                  id="walkthrough-heading"
                  className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]"
                >
                  Write naturally — Ticked parses dates &amp; priorities
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft dark:text-[#B5AEA4]">
                  Try editing the line below to see how phrases like{" "}
                  <code className="rounded bg-stone-900/[0.07] px-1.5 py-0.5 font-mono text-[11px] text-ink dark:bg-white/10 dark:text-[#FAF7F2]">
                    tomorrow
                  </code>
                  ,{" "}
                  <code className="rounded bg-stone-900/[0.07] px-1.5 py-0.5 font-mono text-[11px] text-ink dark:bg-white/10 dark:text-[#FAF7F2]">
                    !high
                  </code>
                  , or{" "}
                  <code className="rounded bg-stone-900/[0.07] px-1.5 py-0.5 font-mono text-[11px] text-ink dark:bg-white/10 dark:text-[#FAF7F2]">
                    weekly
                  </code>{" "}
                  are recognized automatically.
                </p>
              </div>

              {/* Interactive Live Smart-Capture Sandbox */}
              <div className="rounded-2xl border border-stone-900/10 bg-paper/80 p-4 dark:border-white/10 dark:bg-white/[0.04]">
                <label
                  htmlFor="walkthrough-capture-demo"
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
                >
                  Try it live
                </label>
                <input
                  id="walkthrough-capture-demo"
                  type="text"
                  value={demoInput}
                  onChange={(e) => setDemoInput(e.target.value)}
                  className="mt-1.5 block w-full rounded-xl border border-stone-900/10 bg-paper-elevated px-3 py-2 text-sm font-medium text-ink focus:border-ember-500/60 focus:outline-none dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
                />

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted dark:text-[#8E877E]">
                    Parsed:
                  </span>
                  <span className="rounded-full bg-stone-900/[0.07] px-2.5 py-0.5 text-[11px] font-semibold text-ink dark:bg-white/10 dark:text-[#FAF7F2]">
                    {parsedDemo.cleanTitle || "Your task title"}
                  </span>
                  {parsedDemo.dueDateLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                      <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                      {parsedDemo.dueDateLabel}
                    </span>
                  )}
                  {parsedDemo.priority && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold capitalize text-rose-700 dark:text-rose-300">
                      <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                      {parsedDemo.priority}
                    </span>
                  )}
                  {parsedDemo.recurrence && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-sage-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold capitalize text-sage-500 dark:text-sage-400">
                      <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                      {parsedDemo.recurrence}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 border-t border-stone-900/[0.06] pt-2.5 dark:border-white/[0.06]">
                  {SAMPLE_PROMPTS.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setDemoInput(sample)}
                      className="rounded-lg border border-stone-900/10 bg-paper-elevated px-2 py-1 text-[10.5px] font-medium text-ink-soft transition-colors hover:border-ember-500/40 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#B5AEA4] dark:hover:text-white"
                    >
                      &ldquo;{sample}&rdquo;
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11.5px] text-ink-muted dark:text-[#8E877E]">
                Pro tip: Press{" "}
                <kbd className="rounded border border-stone-900/15 px-1.5 py-0.5 font-mono text-[10px] dark:border-white/15">
                  Ctrl+K
                </kbd>{" "}
                anywhere to search or quick-capture, and click{" "}
                <strong>Notes</strong> for multi-line details (Enter creates a
                new line).
              </p>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Smart Views &amp; Inspector
                </p>
                <h2
                  id="walkthrough-heading"
                  className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]"
                >
                  Stay organized without switching folders
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft dark:text-[#B5AEA4]">
                  Group tasks into color-coded collections (and even share them
                  with collaborators). Any task with a due date automatically
                  surfaces in your smart queues.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                      My Day &amp; Upcoming
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft dark:text-[#9C958B]">
                      See everything overdue or due today in one calm view, or
                      preview your next 7 days grouped by date.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ember-500/15 text-ember-600 dark:text-ember-300">
                    <PanelRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                      Click Any Task to Open the Inspector
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft dark:text-[#9C958B]">
                      A slide-over drawer lets you write multi-line notes, pick
                      dates/priorities, and check off nested subtasks with a
                      live progress bar.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-3.5 dark:border-white/[0.08] dark:bg-white/[0.03]">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sage-500/15 text-sage-500 dark:text-sage-400">
                    <ListChecks className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                      Drag to Reorder &amp; Instant Undo
                    </p>
                    <p className="mt-0.5 text-xs text-ink-soft dark:text-[#9C958B]">
                      Drag tasks into your preferred sequence, and if you delete
                      one by accident, tap <strong>Undo</strong> in the toast.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sage-500 dark:text-sage-400">
                  <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                  Deep Work &amp; Wind-Down
                </p>
                <h2
                  id="walkthrough-heading"
                  className="mt-1.5 text-xl font-semibold tracking-[-0.02em] text-ink dark:text-[#FAF7F2]"
                >
                  Built-in Focus Studio &amp; Evening Shutdown
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft dark:text-[#B5AEA4]">
                  When it&rsquo;s time to work on one thing, lock in a task with
                  the Focus Timer and layer gentle procedural soundscapes right
                  in your browser.
                </p>
              </div>

              <div className="rounded-2xl border border-stone-900/[0.08] bg-paper/75 p-4 dark:border-white/[0.08] dark:bg-white/[0.03]">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                  Ambient Soundscapes
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  <div className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-900/[0.08] bg-paper-elevated py-3 text-xs font-semibold text-ink dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#FAF7F2]">
                    <CloudRain
                      className="h-4 w-4 text-sky-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                    Rain
                  </div>
                  <div className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-900/[0.08] bg-paper-elevated py-3 text-xs font-semibold text-ink dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#FAF7F2]">
                    <Waves
                      className="h-4 w-4 text-sage-500 dark:text-sage-400"
                      aria-hidden="true"
                    />
                    Brown Noise
                  </div>
                  <div className="flex flex-col items-center gap-1.5 rounded-xl border border-stone-900/[0.08] bg-paper-elevated py-3 text-xs font-semibold text-ink dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#FAF7F2]">
                    <Flame
                      className="h-4 w-4 text-ember-600 dark:text-ember-400"
                      aria-hidden="true"
                    />
                    Fireplace
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] p-4 dark:border-amber-400/20 dark:bg-amber-400/10">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <Sunset className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    Evening Shutdown Ritual
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-soft dark:text-[#C4BDB3]">
                    At the end of the day, open{" "}
                    <strong>My Day → Evening Shutdown</strong> to celebrate what
                    you ticked and roll unfinished tasks cleanly to tomorrow in
                    one click.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 py-2 text-center animate-fade-in">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-500/15 text-sage-500 shadow-atelier-xs dark:bg-sage-400/20 dark:text-sage-400">
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </div>

              <div>
                <h2
                  id="walkthrough-heading"
                  className="text-2xl font-semibold tracking-[-0.03em] text-ink dark:text-[#FAF7F2]"
                >
                  You&rsquo;re all set,{" "}
                  <em className="font-serif font-normal italic text-ember-600 dark:text-ember-400">
                    {firstName}.
                  </em>
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft dark:text-[#B5AEA4]">
                  {hasLists
                    ? "Your collections are ready whenever you are. You can replay this tour anytime from Account Settings or Ctrl+K."
                    : "Would you like us to spin up a starter \"Personal\" collection so you can capture your first task right away?"}
                </p>
              </div>

              {!hasLists ? (
                <div className="flex flex-col items-center justify-center gap-2.5 pt-1 sm:flex-row">
                  <button
                    type="button"
                    disabled={isCreatingStarter}
                    onClick={() => void handleStarter()}
                    className="btn-ink w-full justify-center gap-2 px-5 py-2.5 text-xs sm:w-auto"
                  >
                    {isCreatingStarter ? (
                      <>
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                        Creating...
                      </>
                    ) : (
                      <>
                        <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Create &ldquo;Personal&rdquo; collection
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingStarter}
                    onClick={onSkipOrFinish}
                    className="w-full rounded-xl border border-stone-900/15 bg-paper px-4 py-2.5 text-xs font-semibold text-ink-soft transition-colors hover:border-stone-900/25 hover:text-ink sm:w-auto dark:border-white/15 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:text-white"
                  >
                    Start with a blank slate
                  </button>
                </div>
              ) : (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onSkipOrFinish}
                    className="btn-ink gap-2 px-6 py-2.5 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Back to workspace
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3 border-t border-stone-900/[0.08] bg-paper/50 px-6 py-3.5 dark:border-white/[0.08] dark:bg-white/[0.02]">
          {/* Clickable Step Dots */}
          <div className="flex items-center gap-1.5" aria-label="Tour progress">
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Go to step ${idx + 1}`}
                aria-current={step === idx ? "step" : undefined}
                className={`h-2 rounded-full transition-all duration-200 ${
                  step === idx
                    ? "w-6 bg-ember-500 dark:bg-ember-400"
                    : "w-2 bg-stone-900/15 hover:bg-stone-900/30 dark:bg-white/20 dark:hover:bg-white/35"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-stone-900/10 bg-paper-elevated px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </button>
            )}

            {step < TOTAL_STEPS - 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
                className="btn-ink gap-1.5 px-4 py-1.5 text-xs"
              >
                {step === 0 ? "Start tour" : "Next"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
