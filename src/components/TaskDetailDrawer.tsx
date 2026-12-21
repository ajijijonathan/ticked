"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  ListChecks,
  Loader2,
  Plus,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { toDateInputValue } from "@/lib/dates";
import type {
  ItemDTO,
  Priority,
  Recurrence,
  SubtaskDTO,
} from "@/lib/types";
import {
  DatePickerPopover,
  PriorityPickerPopover,
  RecurrencePickerPopover,
} from "./CapturePickers";

interface TaskDetailDrawerProps {
  item: ItemDTO | null;
  listTitle: string;
  listColor: string;
  canEdit: boolean;
  onClose: () => void;
  onToggleDone: (item: ItemDTO) => Promise<void>;
  onUpdateItem: (
    itemId: string,
    updates: {
      title: string;
      notes: string | null;
      dueDate: string | null;
      priority: Priority;
      recurrence: Recurrence;
    }
  ) => Promise<boolean>;
  onDeleteItem: (item: ItemDTO) => Promise<void>;
  onAddSubtask: (itemId: string, title: string) => Promise<boolean>;
  onToggleSubtask: (itemId: string, subtask: SubtaskDTO) => Promise<void>;
  onDeleteSubtask: (itemId: string, subtaskId: string) => Promise<void>;
  onStartFocus: (item: ItemDTO, listTitle: string) => void;
}

function formatStamp(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Calm slide-over right-hand task inspector drawer for editing notes, subtasks,
 * due date, priority, and recurrence without crowding the task list.
 */
export function TaskDetailDrawer({
  item,
  listTitle,
  listColor,
  canEdit,
  onClose,
  onToggleDone,
  onUpdateItem,
  onDeleteItem,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onStartFocus,
}: TaskDetailDrawerProps) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [recurrence, setRecurrence] = useState<Recurrence>("none");
  const [isSaving, setIsSaving] = useState(false);
  const [newSubtask, setNewSubtask] = useState("");
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);

  useEffect(() => {
    if (!item) return;
    setTitle(item.title);
    setNotes(item.notes ?? "");
    setDueDate(toDateInputValue(item.dueDate));
    setPriority(item.priority);
    setRecurrence(item.recurrence);
    setNewSubtask("");
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const isTextDirty =
    title.trim() !== item.title || (notes.trim() || "") !== (item.notes ?? "");

  const persistUpdate = async (overrides?: {
    dueDate?: string;
    priority?: Priority;
    recurrence?: Recurrence;
  }) => {
    if (!canEdit) return;
    const nextTitle = title.trim() || item.title;
    const nextDue =
      overrides?.dueDate !== undefined ? overrides.dueDate : dueDate;
    const nextPriority = overrides?.priority ?? priority;
    const nextRecurrence = overrides?.recurrence ?? recurrence;

    setIsSaving(true);
    await onUpdateItem(item.id, {
      title: nextTitle,
      notes: notes.trim() || null,
      dueDate: nextDue || null,
      priority: nextPriority,
      recurrence: nextRecurrence,
    });
    setIsSaving(false);
  };

  const handleSubtaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newSubtask.trim();
    if (!cleaned || !canEdit) return;
    setIsAddingSubtask(true);
    const ok = await onAddSubtask(item.id, cleaned);
    setIsAddingSubtask(false);
    if (ok) setNewSubtask("");
  };

  const doneSubs = item.subtasks.filter((s) => s.isDone).length;
  const totalSubs = item.subtasks.length;
  const subPct = totalSubs > 0 ? Math.round((doneSubs / totalSubs) * 100) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-obsidian/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-inspector-heading"
        className="flex h-full w-full max-w-md flex-col border-l border-stone-900/10 bg-paper-elevated shadow-atelier-lg animate-slide-in-right dark:border-white/10 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 border-b border-stone-900/[0.08] px-6 py-4 dark:border-white/[0.08]">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: listColor }}
              aria-hidden="true"
            />
            <span
              id="task-inspector-heading"
              className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-soft dark:text-[#C4BDB3]"
            >
              {listTitle}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {!item.isDone && (
              <button
                type="button"
                onClick={() => {
                  onStartFocus(item, listTitle);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-ember-500/45 hover:text-ember-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:text-ember-300"
              >
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                Focus
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close task inspector"
              className="rounded-xl p-1.5 text-ink-muted transition-colors hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Status + Editable Title */}
          <div className="flex items-start gap-3">
            <button
              type="button"
              role="checkbox"
              disabled={!canEdit}
              aria-checked={item.isDone}
              aria-label={item.isDone ? "Mark task as open" : "Mark task as done"}
              onClick={() => void onToggleDone(item)}
              style={
                item.isDone
                  ? { backgroundColor: listColor, borderColor: listColor }
                  : undefined
              }
              className={`mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                item.isDone
                  ? "text-white"
                  : "border-stone-400/70 bg-paper hover:border-ember-500 dark:border-white/25 dark:bg-white/[0.04]"
              }`}
            >
              {item.isDone && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
            </button>

            <div className="min-w-0 flex-1">
              <label htmlFor="inspector-task-title" className="sr-only">
                Task title
              </label>
              <input
                id="inspector-task-title"
                type="text"
                disabled={!canEdit}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={250}
                className={`block w-full rounded-xl border border-transparent bg-transparent px-2 py-1 text-lg font-semibold tracking-[-0.02em] focus:border-ember-500/50 focus:bg-paper/70 focus:outline-none disabled:opacity-75 dark:focus:bg-white/[0.04] ${
                  item.isDone
                    ? "text-ink-muted line-through dark:text-[#7E786F]"
                    : "text-ink dark:text-[#FAF7F2]"
                }`}
              />
            </div>
          </div>

          {/* Bespoke Scheduling & Priority Popovers (instant save) */}
          <div className="space-y-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
              Schedule &amp; Priority
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <DatePickerPopover
                value={dueDate}
                disabled={!canEdit}
                onChange={(nextDue) => {
                  setDueDate(nextDue);
                  void persistUpdate({ dueDate: nextDue });
                }}
              />
              <PriorityPickerPopover
                value={priority}
                disabled={!canEdit}
                onChange={(nextPriority) => {
                  setPriority(nextPriority);
                  void persistUpdate({ priority: nextPriority });
                }}
              />
              <RecurrencePickerPopover
                value={recurrence}
                disabled={!canEdit}
                onChange={(nextRecurrence) => {
                  setRecurrence(nextRecurrence);
                  void persistUpdate({ recurrence: nextRecurrence });
                }}
              />
            </div>
          </div>

          {/* Rich Notes Area */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="inspector-task-notes"
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]"
              >
                Notes
              </label>
              <span className="font-mono text-[10px] tabular-nums text-ink-muted/75 dark:text-[#756F67]">
                {notes.length}/4000
              </span>
            </div>
            <textarea
              id="inspector-task-notes"
              rows={8}
              disabled={!canEdit}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onKeyDown={(e) => {
                if (
                  (e.ctrlKey || e.metaKey) &&
                  e.key === "Enter" &&
                  canEdit &&
                  isTextDirty &&
                  !isSaving &&
                  title.trim()
                ) {
                  e.preventDefault();
                  void persistUpdate();
                }
              }}
              maxLength={4000}
              placeholder={
                canEdit
                  ? "Add context, links, meeting notes, or thoughts..."
                  : "No notes added."
              }
              className="block min-h-[180px] w-full resize-y rounded-2xl border border-stone-900/10 bg-paper/75 px-3.5 py-3 text-sm leading-relaxed text-ink placeholder-ink-muted transition-colors focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none disabled:opacity-70 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#E5DFD5] dark:placeholder-[#756F67]"
            />
            {canEdit && (
              <p className="font-mono text-[10px] text-ink-muted/80 dark:text-[#756F67]">
                Press Enter for a new line · Ctrl+Enter to save
              </p>
            )}

            {canEdit && isTextDirty && (
              <div className="flex items-center justify-end gap-2 pt-1 animate-fade-in">
                <button
                  type="button"
                  onClick={() => {
                    setTitle(item.title);
                    setNotes(item.notes ?? "");
                  }}
                  className="rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-soft hover:bg-stone-900/5 dark:text-[#A39C92] dark:hover:bg-white/10"
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={isSaving || !title.trim()}
                  onClick={() => void persistUpdate()}
                  className="btn-ink gap-1.5 px-4 py-1.5 text-xs"
                >
                  {isSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                  {isSaving ? "Saving..." : "Save changes"}
                </button>
              </div>
            )}
          </div>

          {/* Subtasks / Checklist Section */}
          <div className="space-y-3 border-t border-stone-900/[0.08] pt-5 dark:border-white/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#8E877E]">
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                Checklist
              </h3>
              {totalSubs > 0 && (
                <span className="font-mono text-[11px] font-semibold tabular-nums text-ink-soft dark:text-[#C4BDB3]">
                  {doneSubs}/{totalSubs} · {subPct}%
                </span>
              )}
            </div>

            {totalSubs > 0 && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.07] dark:bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${subPct}%`, backgroundColor: listColor }}
                />
              </div>
            )}

            {totalSubs > 0 && (
              <ul role="list" className="space-y-1.5">
                {item.subtasks.map((sub) => (
                  <li
                    key={sub.id}
                    className="group flex items-center justify-between gap-2 rounded-xl border border-stone-900/[0.06] bg-paper/65 px-3 py-2 text-xs dark:border-white/[0.06] dark:bg-white/[0.03]"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      disabled={!canEdit}
                      aria-checked={sub.isDone}
                      onClick={() => void onToggleSubtask(item.id, sub)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:cursor-not-allowed"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          sub.isDone
                            ? "border-ember-500 bg-ember-500 text-white"
                            : "border-stone-400/70 bg-paper-elevated dark:border-white/25 dark:bg-white/[0.04]"
                        }`}
                      >
                        {sub.isDone && (
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        )}
                      </span>
                      <span
                        className={`break-words ${
                          sub.isDone
                            ? "text-ink-muted line-through dark:text-[#6E6860]"
                            : "text-ink dark:text-[#F5F1E8]"
                        }`}
                      >
                        {sub.title}
                      </span>
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => void onDeleteSubtask(item.id, sub.id)}
                        aria-label={`Delete checklist step "${sub.title}"`}
                        className="rounded-lg p-1 text-ink-muted opacity-70 transition-opacity hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100 dark:hover:text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {canEdit && (
              <form onSubmit={handleSubtaskSubmit} className="flex gap-2">
                <label htmlFor="inspector-new-subtask" className="sr-only">
                  Add checklist step
                </label>
                <input
                  id="inspector-new-subtask"
                  type="text"
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  placeholder="Add a checklist step..."
                  maxLength={200}
                  className="block flex-1 rounded-xl border border-stone-900/10 bg-paper/75 px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#756F67]"
                />
                <button
                  type="submit"
                  disabled={isAddingSubtask || !newSubtask.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-stone-900/[0.08] px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ember-500 hover:text-white disabled:opacity-45 dark:bg-white/[0.08] dark:text-[#FAF7F2] dark:hover:bg-ember-500"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Footer Metadata + Safe Delete */}
        <div className="flex items-center justify-between gap-3 border-t border-stone-900/[0.08] px-6 py-3.5 text-[11px] text-ink-muted dark:border-white/[0.08] dark:text-[#8E877E]">
          <div className="font-mono">
            {item.completedAt
              ? `Completed ${formatStamp(item.completedAt)}`
              : `Created ${formatStamp(item.createdAt)}`}
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                const target = item;
                onClose();
                void onDeleteItem(target);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-semibold text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
