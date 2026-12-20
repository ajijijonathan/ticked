"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Repeat,
  Sun,
  Sunrise,
  X,
} from "lucide-react";
import { getTodayDateString, getTomorrowDateString } from "@/lib/dates";
import type { Priority, Recurrence } from "@/lib/types";

function usePopoverClose(
  ref: React.RefObject<HTMLDivElement | null>,
  open: boolean,
  onClose: () => void
) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, open, onClose]);
}

function formatYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getNextWeekDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return formatYmd(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatTriggerDateLabel(ymd: string): string {
  if (!ymd) return "Due date";
  const today = getTodayDateString();
  const tomorrow = getTomorrowDateString();
  if (ymd === today) return "Today";
  if (ymd === tomorrow) return "Tomorrow";
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3) return ymd;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

interface DatePickerPopoverProps {
  value: string; // YYYY-MM-DD or ""
  onChange: (nextValue: string) => void;
  disabled?: boolean;
  align?: "left" | "right";
}

const WEEKDAY_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export function DatePickerPopover({
  value,
  onChange,
  disabled = false,
  align = "left",
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const initialCursor = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split("-").map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [value]);

  const [viewYear, setViewYear] = useState(initialCursor.year);
  const [viewMonth, setViewMonth] = useState(initialCursor.month);

  useEffect(() => {
    if (open) {
      setViewYear(initialCursor.year);
      setViewMonth(initialCursor.month);
    }
  }, [open, initialCursor.year, initialCursor.month]);

  usePopoverClose(containerRef, open, () => setOpen(false));

  const todayStr = getTodayDateString();
  const tomorrowStr = getTomorrowDateString();
  const nextWeekStr = getNextWeekDateString();

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDow = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; ymd: string }> = [];
    for (let i = 0; i < firstDow; i++) {
      cells.push({ day: null, ymd: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ day, ymd: formatYmd(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDate = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  const hasValue = Boolean(value);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
          hasValue
            ? "border-amber-500/35 bg-amber-500/15 text-amber-800 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300"
            : "border-stone-900/10 bg-paper/75 text-ink-soft hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/10"
        }`}
      >
        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{formatTriggerDateLabel(value)}</span>
      </button>

      {hasValue && !disabled && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear due date"
          className="ml-0.5 rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Choose due date"
          className={`absolute top-full z-40 mt-2 w-64 rounded-2xl border border-stone-900/15 bg-paper-elevated p-3 shadow-atelier-lg animate-fade-in dark:border-white/15 dark:bg-obsidian-card dark:shadow-obsidian-card ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {/* 1-Click Quick Date Presets */}
          <div className="grid grid-cols-2 gap-1.5 pb-2.5">
            <button
              type="button"
              onClick={() => selectDate(todayStr)}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                value === todayStr
                  ? "bg-ember-500 text-white"
                  : "bg-paper text-ink hover:bg-stone-900/[0.06] dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:bg-white/10"
              }`}
            >
              <Sun className="h-3 w-3 shrink-0" aria-hidden="true" />
              Today
            </button>
            <button
              type="button"
              onClick={() => selectDate(tomorrowStr)}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                value === tomorrowStr
                  ? "bg-ember-500 text-white"
                  : "bg-paper text-ink hover:bg-stone-900/[0.06] dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:bg-white/10"
              }`}
            >
              <Sunrise className="h-3 w-3 shrink-0" aria-hidden="true" />
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => selectDate(nextWeekStr)}
              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                value === nextWeekStr
                  ? "bg-ember-500 text-white"
                  : "bg-paper text-ink hover:bg-stone-900/[0.06] dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:bg-white/10"
              }`}
            >
              <CalendarDays className="h-3 w-3 shrink-0" aria-hidden="true" />
              Next week
            </button>
            <button
              type="button"
              onClick={() => selectDate("")}
              className="flex items-center gap-1.5 rounded-xl bg-paper px-2.5 py-1.5 text-left text-[11px] font-semibold text-ink-soft transition-colors hover:bg-stone-900/[0.06] hover:text-ink dark:bg-white/[0.05] dark:text-[#A39C92] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              No date
            </button>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center justify-between border-t border-stone-900/[0.08] pt-2.5 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="rounded-lg p-1 text-ink-soft hover:bg-stone-900/[0.06] hover:text-ink dark:text-[#A39C92] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="font-mono text-[11px] font-semibold text-ink dark:text-[#FAF7F2]">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="rounded-lg p-1 text-ink-soft hover:bg-stone-900/[0.06] hover:text-ink dark:text-[#A39C92] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="mt-2 grid grid-cols-7 text-center font-mono text-[10px] font-semibold text-ink-muted dark:text-[#7E786F]">
            {WEEKDAY_HEADERS.map((wd) => (
              <span key={wd} className="py-1">
                {wd}
              </span>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {calendarCells.map((cell) => {
              if (cell.day === null) {
                return <span key={cell.ymd} className="h-7" />;
              }
              const isSelected = value === cell.ymd;
              const isToday = todayStr === cell.ymd;
              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => selectDate(cell.ymd)}
                  className={`flex h-7 w-full items-center justify-center rounded-lg font-mono text-[11px] font-medium tabular-nums transition-colors ${
                    isSelected
                      ? "bg-ember-500 font-bold text-white shadow-atelier-xs"
                      : isToday
                        ? "border border-ember-500/50 bg-ember-500/10 font-bold text-ember-700 dark:text-ember-300"
                        : "text-ink hover:bg-stone-900/[0.07] dark:text-[#E5DFD5] dark:hover:bg-white/10"
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface PriorityPickerPopoverProps {
  value: Priority;
  onChange: (nextValue: Priority) => void;
  disabled?: boolean;
}

const PRIORITY_OPTIONS: Array<{
  value: Priority;
  label: string;
  dot: string;
  activeClass: string;
}> = [
  {
    value: "high",
    label: "High",
    dot: "bg-rose-500",
    activeClass:
      "border-rose-500/35 bg-rose-500/15 text-rose-700 dark:border-rose-400/35 dark:bg-rose-500/20 dark:text-rose-300",
  },
  {
    value: "medium",
    label: "Medium",
    dot: "bg-amber-500",
    activeClass:
      "border-stone-900/10 bg-paper/75 text-ink-soft hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/10",
  },
  {
    value: "low",
    label: "Low",
    dot: "bg-sky-500",
    activeClass:
      "border-sky-500/35 bg-sky-500/15 text-sky-700 dark:border-sky-400/35 dark:bg-sky-500/20 dark:text-sky-300",
  },
];

export function PriorityPickerPopover({
  value,
  onChange,
  disabled = false,
}: PriorityPickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  usePopoverClose(containerRef, open, () => setOpen(false));

  const current =
    PRIORITY_OPTIONS.find((p) => p.value === value) ?? PRIORITY_OPTIONS[1];

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${current.activeClass}`}
      >
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{current.label}</span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Choose priority"
          className="absolute left-0 top-full z-40 mt-2 w-36 rounded-2xl border border-stone-900/15 bg-paper-elevated p-1.5 shadow-atelier-lg animate-fade-in dark:border-white/15 dark:bg-obsidian-card dark:shadow-obsidian-card"
        >
          {PRIORITY_OPTIONS.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-ember-500/[0.12] text-ink dark:bg-ember-400/15 dark:text-[#FAF7F2]"
                      : "text-ink-soft hover:bg-stone-900/[0.05] hover:text-ink dark:text-[#C4BDB3] dark:hover:bg-white/[0.06] dark:hover:text-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${opt.dot}`}
                      aria-hidden="true"
                    />
                    {opt.label}
                  </span>
                  {selected && (
                    <Check
                      className="h-3.5 w-3.5 text-ember-500"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface RecurrencePickerPopoverProps {
  value: Recurrence;
  onChange: (nextValue: Recurrence) => void;
  disabled?: boolean;
}

const RECURRENCE_OPTIONS: Array<{ value: Recurrence; label: string }> = [
  { value: "none", label: "No repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function RecurrencePickerPopover({
  value,
  onChange,
  disabled = false,
}: RecurrencePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  usePopoverClose(containerRef, open, () => setOpen(false));

  const current =
    RECURRENCE_OPTIONS.find((r) => r.value === value) ?? RECURRENCE_OPTIONS[0];
  const isActive = value !== "none";

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
          isActive
            ? "border-sage-500/35 bg-sage-500/15 text-sage-500 dark:border-sage-400/35 dark:bg-sage-400/20 dark:text-sage-400"
            : "border-stone-900/10 bg-paper/75 text-ink-soft hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/10"
        }`}
      >
        <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{current.label}</span>
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Choose repeat schedule"
          className="absolute left-0 top-full z-40 mt-2 w-36 rounded-2xl border border-stone-900/15 bg-paper-elevated p-1.5 shadow-atelier-lg animate-fade-in dark:border-white/15 dark:bg-obsidian-card dark:shadow-obsidian-card"
        >
          {RECURRENCE_OPTIONS.map((opt) => {
            const selected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-ember-500/[0.12] text-ink dark:bg-ember-400/15 dark:text-[#FAF7F2]"
                      : "text-ink-soft hover:bg-stone-900/[0.05] hover:text-ink dark:text-[#C4BDB3] dark:hover:bg-white/[0.06] dark:hover:text-white"
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected && (
                    <Check
                      className="h-3.5 w-3.5 text-ember-500"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
