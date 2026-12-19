import type { Priority, Recurrence } from "./types";

export interface ParsedNaturalTask {
  cleanTitle: string;
  dueDate: string | null;
  dueDateLabel: string | null;
  priority: Priority | null;
  recurrence: Recurrence | null;
  hasTokens: boolean;
}

const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatReadableLabel(target: Date, today: Date): string {
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  return target.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/**
 * Parses natural-language due dates, priority markers, and recurrence schedules
 * out of a quick-capture string (e.g. "Pay rent tomorrow !high every month").
 */
export function parseNaturalTask(
  rawInput: string,
  now: Date = new Date()
): ParsedNaturalTask {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      cleanTitle: "",
      dueDate: null,
      dueDateLabel: null,
      priority: null,
      recurrence: null,
      hasTokens: false,
    };
  }

  let working = trimmed;
  let priority: Priority | null = null;
  let recurrence: Recurrence | null = null;
  let parsedDate: Date | null = null;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const stripMatch = (regex: RegExp): RegExpExecArray | null => {
    const m = regex.exec(working);
    if (!m) return null;
    working = `${working.slice(0, m.index)} ${working.slice(m.index + m[0].length)}`;
    return m;
  };

  // 1. Priority markers: !high / !urgent / p1 / !!!, !medium / !med / p2, !low / p3
  if (stripMatch(/(?:^|\s)(?:!high|!urgent|\bp1\b|!!!)(?=\s|$)/i)) {
    priority = "high";
  } else if (stripMatch(/(?:^|\s)(?:!medium|!med|\bp2\b|!!)(?=\s|$)/i)) {
    priority = "medium";
  } else if (stripMatch(/(?:^|\s)(?:!low|\bp3\b)(?=\s|$)/i)) {
    priority = "low";
  }

  // 2. Recurrence phrases: every day / daily, every week / weekly, every month / monthly
  if (stripMatch(/\b(?:every\s+day|everyday|daily)\b/i)) {
    recurrence = "daily";
  } else if (stripMatch(/\b(?:every\s+week|weekly)\b/i)) {
    recurrence = "weekly";
  } else if (stripMatch(/\b(?:every\s+month|monthly)\b/i)) {
    recurrence = "monthly";
  }

  // 3. Natural date phrases (ordered from most specific to simplest)
  const inRelative = stripMatch(
    /\bin\s+(\d{1,2})\s+(day|days|week|weeks)\b/i
  );
  if (inRelative) {
    const amount = Number.parseInt(inRelative[1], 10);
    const unit = inRelative[2].toLowerCase();
    const d = new Date(today);
    d.setDate(d.getDate() + (unit.startsWith("week") ? amount * 7 : amount));
    parsedDate = d;
  }

  if (!parsedDate) {
    const monthDay = stripMatch(
      /\b(?:on\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?\b/i
    );
    if (monthDay) {
      const monthIdx = MONTHS[monthDay[1].toLowerCase()];
      const dayNum = Number.parseInt(monthDay[2], 10);
      if (monthIdx !== undefined && dayNum >= 1 && dayNum <= 31) {
        const candidate = new Date(today.getFullYear(), monthIdx, dayNum);
        if (candidate.getMonth() === monthIdx) {
          if (candidate.getTime() < today.getTime()) {
            candidate.setFullYear(candidate.getFullYear() + 1);
          }
          parsedDate = candidate;
        }
      }
    }
  }

  if (!parsedDate && stripMatch(/\b(?:today|tonight)\b/i)) {
    parsedDate = new Date(today);
  }

  if (!parsedDate && stripMatch(/\b(?:tomorrow|tmrw)\b/i)) {
    const d = new Date(today);
    d.setDate(d.getDate() + 1);
    parsedDate = d;
  }

  if (!parsedDate && stripMatch(/\bnext\s+week\b/i)) {
    const d = new Date(today);
    d.setDate(d.getDate() + 7);
    parsedDate = d;
  }

  if (!parsedDate) {
    const weekdayMatch = stripMatch(
      /\b(?:(next|this)\s+)?(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)\b/i
    );
    if (weekdayMatch) {
      const modifier = weekdayMatch[1]?.toLowerCase();
      const targetDow = WEEKDAYS[weekdayMatch[2].toLowerCase()];
      if (targetDow !== undefined) {
        let delta = (targetDow - today.getDay() + 7) % 7;
        if (delta === 0) delta = 7;
        if (modifier === "next" && delta <= 7 && today.getDay() !== targetDow) {
          // If user explicitly says "next Monday" when today is Sunday, keep upcoming Monday;
          // if target is later this same week, push to the following week.
          if (targetDow > today.getDay()) {
            delta += 7;
          }
        }
        const d = new Date(today);
        d.setDate(d.getDate() + delta);
        parsedDate = d;
      }
    }
  }

  // Clean up stray punctuation/prepositions left behind at the end after token removal
  const cleaned = working
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:])$/, "$1")
    .trim();

  const hasTokens = Boolean(parsedDate || priority || recurrence);
  const finalTitle = cleaned.length > 0 ? cleaned : trimmed;

  return {
    cleanTitle: finalTitle,
    dueDate: parsedDate ? formatYmd(parsedDate) : null,
    dueDateLabel: parsedDate ? formatReadableLabel(parsedDate, today) : null,
    priority,
    recurrence,
    hasTokens,
  };
}
