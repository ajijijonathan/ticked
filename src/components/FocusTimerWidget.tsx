"use client";

import React from "react";
import {
  Check,
  CloudRain,
  Flame,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  Waves,
  X,
} from "lucide-react";
import type { SoundscapeMode } from "@/lib/ambientAudio";
import type { ItemDTO } from "@/lib/types";
import {
  FOCUS_PRESETS,
  type FocusSessionController,
  type FocusTarget,
} from "@/lib/useFocusSession";

interface FocusTimerWidgetProps {
  focus: FocusSessionController;
  focusTarget: FocusTarget | null;
  openTaskOptions: FocusTarget[];
  onSelectFocusTarget: (target: FocusTarget | null) => void;
  onCompleteFocusedTask: (item: ItemDTO) => Promise<void>;
  showHeader?: boolean;
}

const SOUNDSCAPE_OPTIONS: Array<{
  id: Exclude<SoundscapeMode, "off">;
  label: string;
}> = [
  { id: "rain", label: "Rain" },
  { id: "brown", label: "Brown" },
  { id: "fireplace", label: "Fire" },
];

export function FocusTimerWidget({
  focus,
  focusTarget,
  openTaskOptions,
  onSelectFocusTarget,
  onCompleteFocusedTask,
  showHeader = true,
}: FocusTimerWidgetProps) {
  const ringR = 46;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - focus.progress);

  return (
    <div>
      {showHeader && (
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
            <Timer className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
            Focus Timer
          </h2>
          <button
            type="button"
            onClick={focus.toggleSoundEnabled}
            aria-label={
              focus.soundEnabled ? "Mute timer chime" : "Enable timer chime"
            }
            title={focus.soundEnabled ? "Chime on" : "Chime muted"}
            className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
          >
            {focus.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {/* Active Task Selector */}
      <div className={showHeader ? "mt-3" : ""}>
        {focusTarget ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-ember-500/25 bg-ember-500/[0.08] px-2.5 py-2 dark:border-ember-400/25 dark:bg-ember-400/10">
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                {focusTarget.item.title}
              </p>
              <p className="truncate font-mono text-[10px] text-ink-muted dark:text-[#A39C92]">
                {focusTarget.listTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                focus.clearSession();
                onSelectFocusTarget(null);
              }}
              aria-label="Clear focused task"
              className="rounded-lg p-1 text-ink-muted hover:text-ink dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <select
            aria-label="Choose a task to focus on"
            value=""
            onChange={(e) => {
              const found = openTaskOptions.find(
                (o) => o.item.id === e.target.value
              );
              if (found) onSelectFocusTarget(found);
            }}
            className="block w-full rounded-xl border border-stone-900/10 bg-paper/75 px-2.5 py-1.5 text-xs text-ink-soft focus:border-ember-500/60 focus:outline-none dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#C4BDB3]"
          >
            <option value="">Pick a task to focus on...</option>
            {openTaskOptions.slice(0, 20).map((opt) => (
              <option key={opt.item.id} value={opt.item.id}>
                {opt.item.title} ({opt.listTitle})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Countdown Ring */}
      <div className="mt-4 flex flex-col items-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <svg viewBox="0 0 108 108" className="h-28 w-28 -rotate-90">
            <circle
              cx="54"
              cy="54"
              r={ringR}
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              className="text-stone-900/[0.08] dark:text-white/[0.08]"
            />
            <circle
              cx="54"
              cy="54"
              r={ringR}
              fill="none"
              stroke={focus.sessionFinished ? "#2E7D63" : "#D95D39"}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-linear"
            />
          </svg>
          <div className="absolute text-center">
            <p className="font-mono text-2xl font-bold tabular-nums tracking-tight text-ink dark:text-[#FAF7F2]">
              {focus.formattedTime}
            </p>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              {focus.sessionFinished
                ? "Complete"
                : focus.isRunning
                  ? "Focusing"
                  : "Ready"}
            </p>
          </div>
        </div>

        {/* Preset Pills */}
        <div className="mt-3 flex items-center gap-1.5">
          {FOCUS_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => focus.selectPreset(preset.seconds)}
              className={`rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
                focus.totalSeconds === preset.seconds
                  ? "bg-ink text-[#FAF7F2] dark:bg-[#F5F1E8] dark:text-[#12110F]"
                  : "bg-stone-900/[0.06] text-ink-soft hover:bg-stone-900/10 dark:bg-white/[0.06] dark:text-[#A39C92] dark:hover:bg-white/10"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="mt-3.5 flex w-full items-center gap-2">
          <button
            type="button"
            onClick={focus.toggleRunning}
            className="btn-ink flex-1 gap-1.5 py-2 text-xs"
          >
            {focus.isRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {focus.remainingSeconds < focus.totalSeconds &&
                focus.remainingSeconds > 0
                  ? "Resume"
                  : "Start"}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={focus.resetTimer}
            aria-label="Reset timer"
            className="rounded-xl border border-stone-900/10 bg-paper p-2 text-ink-soft transition-colors hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Post-Session Check-Off Prompt */}
        {focus.sessionFinished && focusTarget && !focusTarget.item.isDone && (
          <button
            type="button"
            onClick={() => {
              const itemToFinish = focusTarget.item;
              focus.clearSession();
              onSelectFocusTarget(null);
              void onCompleteFocusedTask(itemToFinish);
            }}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-sage-500 px-3 py-2 text-xs font-semibold text-white shadow-atelier-xs transition-colors hover:bg-sage-500/90 animate-fade-in"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Session done! Tick off task
          </button>
        )}

        {/* Built-in Web Audio Ambient Focus Soundscapes */}
        <div className="mt-4 w-full border-t border-stone-900/[0.08] pt-3.5 dark:border-white/[0.08]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
              <Headphones
                className="h-3 w-3 text-ember-500"
                aria-hidden="true"
              />
              Soundscape
            </span>
            {focus.soundscape !== "off" && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-sage-500 dark:text-sage-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage-500 dark:bg-sage-400" />
                Playing
              </span>
            )}
          </div>

          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {SOUNDSCAPE_OPTIONS.map((opt) => {
              const active = focus.soundscape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => focus.selectSoundscape(opt.id)}
                  className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition-all ${
                    active
                      ? "border-ember-500/45 bg-ember-500/15 text-ember-700 shadow-atelier-xs dark:border-ember-400/45 dark:bg-ember-400/20 dark:text-ember-300"
                      : "border-stone-900/10 bg-paper/70 text-ink-soft hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#B5AEA4] dark:hover:text-white"
                  }`}
                >
                  {opt.id === "rain" ? (
                    <CloudRain className="h-3 w-3" aria-hidden="true" />
                  ) : opt.id === "brown" ? (
                    <Waves className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Flame className="h-3 w-3" aria-hidden="true" />
                  )}
                  {opt.label}
                </button>
              );
            })}
          </div>

          {focus.soundscape !== "off" && (
            <div className="mt-2.5 flex items-center gap-2 animate-fade-in">
              <Volume2
                className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                aria-hidden="true"
              />
              <label htmlFor="focus-soundscape-volume" className="sr-only">
                Ambient soundscape volume
              </label>
              <input
                id="focus-soundscape-volume"
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={focus.ambientVolume}
                onChange={(e) =>
                  focus.setAmbientVolume(Number.parseFloat(e.target.value))
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-stone-900/15 accent-ember-500 dark:bg-white/15 dark:accent-ember-400"
              />
              <span className="w-7 text-right font-mono text-[10px] tabular-nums text-ink-muted">
                {Math.round(focus.ambientVolume * 100)}%
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
