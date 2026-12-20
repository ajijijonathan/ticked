"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AmbientSoundscapeEngine,
  type SoundscapeMode,
} from "./ambientAudio";
import type { ItemDTO } from "./types";

export interface FocusTarget {
  item: ItemDTO;
  listTitle: string;
}

export const FOCUS_PRESETS = [
  { label: "25m", seconds: 25 * 60 },
  { label: "15m", seconds: 15 * 60 },
  { label: "5m", seconds: 5 * 60 },
] as const;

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

export interface FocusSessionController {
  totalSeconds: number;
  remainingSeconds: number;
  formattedTime: string;
  progress: number;
  isRunning: boolean;
  sessionFinished: boolean;
  soundEnabled: boolean;
  soundscape: SoundscapeMode;
  ambientVolume: number;
  selectPreset: (seconds: number) => void;
  toggleRunning: () => void;
  resetTimer: () => void;
  toggleSoundEnabled: () => void;
  selectSoundscape: (mode: Exclude<SoundscapeMode, "off">) => void;
  setAmbientVolume: (volume: number) => void;
  clearSession: () => void;
}

/**
 * Shared Focus Pomodoro Timer + Web Audio Ambient Soundscape controller.
 * Powers both the desktop FocusRail (xl+) and the mobile/laptop Focus sheet (< xl)
 * from a single AudioContext and countdown timer.
 */
export function useFocusSession(
  focusTarget: FocusTarget | null
): FocusSessionController {
  const [totalSeconds, setTotalSeconds] = useState<number>(
    FOCUS_PRESETS[0].seconds
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    FOCUS_PRESETS[0].seconds
  );
  const [isRunning, setIsRunning] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundscape, setSoundscape] = useState<SoundscapeMode>("off");
  const [ambientVolume, setAmbientVolumeState] = useState(0.45);

  const lastTargetIdRef = useRef<string | null>(null);
  const audioEngineRef = useRef<AmbientSoundscapeEngine | null>(null);

  useEffect(() => {
    try {
      const savedVol = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (savedVol) {
        const parsed = Number.parseFloat(savedVol);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
          setAmbientVolumeState(parsed);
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

  // Automatically start timer when a new focus target is chosen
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

  const selectPreset = useCallback((seconds: number) => {
    setIsRunning(false);
    setSessionFinished(false);
    setTotalSeconds(seconds);
    setRemainingSeconds(seconds);
  }, []);

  const toggleRunning = useCallback(() => {
    if (remainingSeconds === 0) {
      setRemainingSeconds(totalSeconds);
      setSessionFinished(false);
    }
    setIsRunning((r) => !r);
  }, [remainingSeconds, totalSeconds]);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setSessionFinished(false);
    setRemainingSeconds(totalSeconds);
  }, [totalSeconds]);

  const clearSession = useCallback(() => {
    setIsRunning(false);
    setSessionFinished(false);
    setRemainingSeconds(totalSeconds);
  }, [totalSeconds]);

  const toggleSoundEnabled = useCallback(() => {
    setSoundEnabled((s) => !s);
  }, []);

  const selectSoundscape = useCallback(
    (mode: Exclude<SoundscapeMode, "off">) => {
      setSoundscape((prev) => {
        const nextMode: SoundscapeMode = prev === mode ? "off" : mode;
        if (!audioEngineRef.current) {
          audioEngineRef.current = new AmbientSoundscapeEngine();
        }
        audioEngineRef.current.setVolume(ambientVolume);
        audioEngineRef.current.setMode(nextMode);
        return nextMode;
      });
    },
    [ambientVolume]
  );

  const setAmbientVolume = useCallback((nextVol: number) => {
    setAmbientVolumeState(nextVol);
    audioEngineRef.current?.setVolume(nextVol);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(nextVol));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");
  const formattedTime = `${mins}:${secs}`;
  const progress =
    totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;

  return {
    totalSeconds,
    remainingSeconds,
    formattedTime,
    progress,
    isRunning,
    sessionFinished,
    soundEnabled,
    soundscape,
    ambientVolume,
    selectPreset,
    toggleRunning,
    resetTimer,
    toggleSoundEnabled,
    selectSoundscape,
    setAmbientVolume,
    clearSession,
  };
}
