"use client";

import React, { useEffect } from "react";
import { Timer, Volume2, VolumeX, X } from "lucide-react";
import type { ItemDTO } from "@/lib/types";
import type { FocusSessionController, FocusTarget } from "@/lib/useFocusSession";
import { FocusTimerWidget } from "./FocusTimerWidget";

interface FocusSheetModalProps {
  open: boolean;
  focus: FocusSessionController;
  focusTarget: FocusTarget | null;
  openTaskOptions: FocusTarget[];
  onSelectFocusTarget: (target: FocusTarget | null) => void;
  onCompleteFocusedTask: (item: ItemDTO) => Promise<void>;
  onClose: () => void;
}

/**
 * Calm mobile & compact-laptop Focus Timer + Ambient Soundscape modal (< xl screens).
 * Shares the exact same timer & Web Audio session as the desktop FocusRail.
 */
export function FocusSheetModal({
  open,
  focus,
  focusTarget,
  openTaskOptions,
  onSelectFocusTarget,
  onCompleteFocusedTask,
  onClose,
}: FocusSheetModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-obsidian/70 p-0 backdrop-blur-md sm:items-center sm:p-4 xl:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="focus-sheet-title"
        className="w-full max-w-sm rounded-t-[28px] border border-stone-900/10 bg-paper-elevated p-6 shadow-atelier-lg animate-rise-in sm:rounded-[28px] dark:border-white/10 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-ember-500/[0.12] text-ember-600 dark:bg-ember-400/15 dark:text-ember-300"
              aria-hidden="true"
            >
              <Timer className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="focus-sheet-title"
                className="text-sm font-semibold text-ink dark:text-[#FAF7F2]"
              >
                Focus Studio
              </h2>
              <p className="font-mono text-[10px] text-ink-muted dark:text-[#8E877E]">
                Pomodoro &amp; ambient soundscapes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={focus.toggleSoundEnabled}
              aria-label={
                focus.soundEnabled ? "Mute timer chime" : "Enable timer chime"
              }
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            >
              {focus.soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close focus studio"
              className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <FocusTimerWidget
          focus={focus}
          focusTarget={focusTarget}
          openTaskOptions={openTaskOptions}
          onSelectFocusTarget={onSelectFocusTarget}
          onCompleteFocusedTask={onCompleteFocusedTask}
          showHeader={false}
        />
      </div>
    </div>
  );
}
