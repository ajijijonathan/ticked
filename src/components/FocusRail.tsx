"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  CloudRain,
  Command,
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
import {
  AmbientSoundscapeEngine,
  type SoundscapeMode,
} from "@/lib/ambientAudio";
import { formatDueDateLabel, getDueStatus } from "@/lib/dates";
import type { ItemDTO, ListWithItemsDTO } from "@/lib/types";

export interface FocusTarget {
  item: ItemDTO;
  listTitle: string;
}

interface FocusRailProps {
  lists: ListWithItemsDTO[];
  activeListId: string | null;
  focusTarget: FocusTarget | null;
  onSelectList: (listId: string) => void;
  onSelectFocusTarget: (target: FocusTarget | null) => void;
  onCompleteFocusedTask: (item: ItemDTO) => Promise<void>;
}

const PRESETS = [
  { label: "25m", seconds: 25 * 60 },
  { label: "15m", seconds: 15 * 60 },
  { label: "5m", seconds: 5 * 60 },
] as const;

const SOUNDSCAPE_OPTIONS: Array<{
  id: Exclude<SoundscapeMode, "off">;
  label: string;
}> = [
  { id: "rain", label: "Rain" },
  { id: "brown", label: "Brown" },
  { id: "fireplace", label: "Fire" },
];

const VOLUME_STORAGE_KEY = "ticked-focus-soundscape-volume";

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5 calm triad
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.95);
    });
    window.setTimeout(() => {
      void ctx.close();
    }, 1800);
  } catch {
    // Ignore audio context restrictions if blocked
  }
}

export function FocusRail({
  lists,
  activeListId,
  focusTarget,
  onSelectList,
  onSelectFocusTarget,
  onCompleteFocusedTask,
}: FocusRailProps) {
  const [totalSeconds, setTotalSeconds] = useState<number>(PRESETS[0].seconds);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    PRESETS[0].seconds
  );
  const [isRunning, setIsRunning] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundscape, setSoundscape] = useState<SoundscapeMode>("off");
  const [ambientVolume, setAmbientVolume] = useState(0.45);
  const lastTargetIdRef = useRef<string | null>(null);
  const audioEngineRef = useRef<AmbientSoundscapeEngine | null>(null);

  useEffect(() => {
    try {
      const savedVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (savedVol) {
        const parsed = Number.parseFloat(savedVol);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          setAmbientVolume(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }

    return () => {
      audioEngineRef.current?.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const handleSelectSoundscape = (mode: Exclude<SoundscapeMode, "off">) => {
    const nextMode: SoundscapeMode = soundscape === mode ? "off" : mode;
    if (!audioEngineRef.current) {
      audioEngineRef.current = new AmbientSoundscapeEngine();
    }
    audioEngineRef.current.setVolume(ambientVolume);
    audioEngineRef.current.setMode(nextMode);
    setSoundscape(nextMode);
  };

  const handleAmbientVolumeChange = (nextVol: number) => {
    setAmbientVolume(nextVol);
    audioEngineRef.current?.setVolume(nextVol);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(nextVol));
    } catch {
      // Ignore storage errors
    }
  };

  // Sync focusTarget if user picks a new task to focus on
  useEffect(() => {
    const nextId = focusTarget?.item.id ?? null;
    if (nextId && nextId !== lastTargetIdRef.current) {
      lastTargetIdRef.current = nextId;
      setRemainingSeconds(totalSeconds);
      setSessionFinished(false);
      setIsRunning(true);
    } else if (!nextId) {
      lastTargetIdRef.current = null;
    }
  }, [focusTarget, totalSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          setSessionFinished(true);
          if (soundEnabled) playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, soundEnabled]);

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

  const openTaskOptions = useMemo(() => {
    const opts: FocusTarget[] = [];
    for (const list of lists) {
      for (const item of list.items) {
        if (!item.isDone) {
          opts.push({ item, listTitle: list.title });
        }
      }
    }
    return opts;
  }, [lists]);

  const totalOpen = openTaskOptions.length;

  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");
  const progress =
    totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
  const ringR = 46;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - progress);

  const selectPreset = (seconds: number) => {
    setIsRunning(false);
    setSessionFinished(false);
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
  };

  return (
    <aside
      aria-label="Focus timer and upcoming deadlines"
      className="sticky top-24 hidden h-fit w-72 shrink-0 space-y-4 xl:block"
    >
      {/* Built-in Pomodoro Focus Timer */}
      <section className="atelier-surface rounded-[24px] p-5">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
            <Timer className="h-3.5 w-3.5 text-ember-500" aria-hidden="true" />
            Focus Timer
          </h2>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? "Mute timer chime" : "Enable timer chime"}
            title={soundEnabled ? "Chime on" : "Chime muted"}
            className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Active Task Selector */}
        <div className="mt-3">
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
                  setIsRunning(false);
                  setSessionFinished(false);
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
                stroke={sessionFinished ? "#2E7D63" : "#D95D39"}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-linear"
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-mono text-2xl font-bold tabular-nums tracking-tight text-ink dark:text-[#FAF7F2]">
                {mins}:{secs}
              </p>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                {sessionFinished
                  ? "Complete"
                  : isRunning
                    ? "Focusing"
                    : "Ready"}
              </p>
            </div>
          </div>

          {/* Preset Pills */}
          <div className="mt-3 flex items-center gap-1.5">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => selectPreset(preset.seconds)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
                  totalSeconds === preset.seconds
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
              onClick={() => {
                if (remainingSeconds === 0) {
                  setRemainingSeconds(totalSeconds);
                  setSessionFinished(false);
                }
                setIsRunning((r) => !r);
              }}
              className="btn-ink flex-1 gap-1.5 py-2 text-xs"
            >
              {isRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {remainingSeconds < totalSeconds && remainingSeconds > 0
                    ? "Resume"
                    : "Start"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setSessionFinished(false);
                setRemainingSeconds(totalSeconds);
              }}
              aria-label="Reset timer"
              className="rounded-xl border border-stone-900/10 bg-paper p-2 text-ink-soft transition-colors hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Post-Session Check-Off Prompt */}
          {sessionFinished && focusTarget && !focusTarget.item.isDone && (
            <button
              type="button"
              onClick={() => {
                const itemToFinish = focusTarget.item;
                setSessionFinished(false);
                setRemainingSeconds(totalSeconds);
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
                <Headphones className="h-3 w-3 text-ember-500" aria-hidden="true" />
                Soundscape
              </span>
              {soundscape !== "off" && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-sage-500 dark:text-sage-400">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage-500 dark:bg-sage-400" />
                  Playing
                </span>
              )}
            </div>

            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {SOUNDSCAPE_OPTIONS.map((opt) => {
                const active = soundscape === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectSoundscape(opt.id)}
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

            {soundscape !== "off" && (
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
                  value={ambientVolume}
                  onChange={(e) =>
                    handleAmbientVolumeChange(Number.parseFloat(e.target.value))
                  }
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-stone-900/15 accent-ember-500 dark:bg-white/15 dark:accent-ember-400"
                />
                <span className="w-7 text-right font-mono text-[10px] tabular-nums text-ink-muted">
                  {Math.round(ambientVolume * 100)}%
                </span>
              </div>
            )}
          </div>
        </div>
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
                        <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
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
