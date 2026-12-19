"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Flag,
  GripVertical,
  ListChecks,
  Pencil,
  Plus,
  Repeat,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import {
  formatDueDateLabel,
  getDueStatus,
  toDateInputValue,
} from "@/lib/dates";
import type { ItemDTO, Priority, Recurrence, SubtaskDTO } from "@/lib/types";

interface ItemRowProps {
  item: ItemDTO;
  index?: number;
  accentColor?: string;
  canEdit?: boolean;
  canReorder?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  isFocusedTask?: boolean;
  onDragStartItem?: (itemId: string) => void;
  onDragOverItem?: (e: React.DragEvent, itemId: string) => void;
  onDropItem?: (targetItemId: string) => void;
  onDragEndItem?: () => void;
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
  onStartFocus?: (item: ItemDTO) => void;
}

const PRIORITY_STYLES: Record<Priority, { label: string; pill: string }> = {
  high: {
    label: "High",
    pill: "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  },
  medium: {
    label: "Medium",
    pill: "bg-stone-900/[0.06] text-ink-soft dark:bg-white/[0.06] dark:text-[#B5AEA4]",
  },
  low: {
    label: "Low",
    pill: "bg-sky-500/15 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  },
};

export function ItemRow({
  item,
  index = 0,
  accentColor = "#d95d39",
  canEdit = true,
  canReorder = false,
  isDragging = false,
  isDragOver = false,
  isFocusedTask = false,
  onDragStartItem,
  onDragOverItem,
  onDropItem,
  onDragEndItem,
  onToggleDone,
  onUpdateItem,
  onDeleteItem,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onStartFocus,
}: ItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(item.title);
  const [editNotes, setEditNotes] = useState(item.notes ?? "");
  const [editDueDate, setEditDueDate] = useState(toDateInputValue(item.dueDate));
  const [editPriority, setEditPriority] = useState<Priority>(item.priority);
  const [editRecurrence, setEditRecurrence] = useState<Recurrence>(
    item.recurrence
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [justChecked, setJustChecked] = useState(false);
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);

  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    };
  }, []);

  const dueStatus = getDueStatus(item.dueDate, item.isDone);
  const dueLabel = formatDueDateLabel(item.dueDate);
  const doneSubtasks = item.subtasks.filter((s) => s.isDone).length;
  const totalSubtasks = item.subtasks.length;

  const startEditing = () => {
    if (!canEdit) return;
    setEditTitle(item.title);
    setEditNotes(item.notes ?? "");
    setEditDueDate(toDateInputValue(item.dueDate));
    setEditPriority(item.priority);
    setEditRecurrence(item.recurrence);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
  };

  const handleToggle = () => {
    if (!canEdit) return;
    if (!item.isDone) {
      setJustChecked(true);
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
      checkTimerRef.current = setTimeout(() => setJustChecked(false), 500);
    }
    void onToggleDone(item);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    setIsSaving(true);
    const ok = await onUpdateItem(item.id, {
      title: trimmed,
      notes: editNotes.trim() || null,
      dueDate: editDueDate || null,
      priority: editPriority,
      recurrence: editRecurrence,
    });
    setIsSaving(false);
    if (ok) {
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    if (!canEdit) return;
    setIsDeleting(true);
    await onDeleteItem(item);
    setIsDeleting(false);
  };

  const handleAddSubtaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed || !canEdit) return;
    setIsAddingSubtask(true);
    const ok = await onAddSubtask(item.id, trimmed);
    setIsAddingSubtask(false);
    if (ok) {
      setNewSubtaskTitle("");
    }
  };

  if (isEditing) {
    return (
      <li className="rounded-[20px] border border-ember-500/50 bg-paper-elevated p-4 shadow-atelier-md ring-4 ring-ember-500/10 animate-fade-in dark:border-ember-400/45 dark:bg-obsidian-card dark:shadow-obsidian-card dark:ring-ember-400/15">
        <form onSubmit={handleSave} className="space-y-3.5" aria-label="Edit item">
          <div>
            <label
              htmlFor={`edit-item-title-${item.id}`}
              className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
            >
              Task title
            </label>
            <input
              id={`edit-item-title-${item.id}`}
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelEditing();
                }
              }}
              maxLength={250}
              required
              autoFocus
              className="mt-1.5 block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-2 text-sm font-medium text-ink focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`edit-item-notes-${item.id}`}
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
              >
                Notes
              </label>
              <input
                id={`edit-item-notes-${item.id}`}
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    cancelEditing();
                  }
                }}
                placeholder="Optional details..."
                maxLength={1000}
                className="mt-1.5 block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-1.5 text-sm text-ink focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
              />
            </div>

            <div>
              <label
                htmlFor={`edit-item-due-${item.id}`}
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
              >
                Due date
              </label>
              <div className="mt-1.5 flex items-center gap-1.5">
                <input
                  id={`edit-item-due-${item.id}`}
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-1.5 text-sm text-ink focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
                />
                {editDueDate && (
                  <button
                    type="button"
                    onClick={() => setEditDueDate("")}
                    aria-label="Clear due date"
                    className="rounded-xl border border-stone-900/10 p-1.5 text-ink-soft hover:bg-stone-900/5 dark:border-white/10 dark:text-[#9C958B] dark:hover:bg-white/10"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor={`edit-item-priority-${item.id}`}
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
              >
                Priority
              </label>
              <select
                id={`edit-item-priority-${item.id}`}
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as Priority)}
                className="mt-1.5 block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-1.5 text-sm text-ink focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
              >
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={`edit-item-recurrence-${item.id}`}
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
              >
                Repeats
              </label>
              <select
                id={`edit-item-recurrence-${item.id}`}
                value={editRecurrence}
                onChange={(e) =>
                  setEditRecurrence(e.target.value as Recurrence)
                }
                className="mt-1.5 block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-1.5 text-sm text-ink focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-stone-900/[0.06] pt-3 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={isSaving}
              className="rounded-xl border border-stone-900/10 px-3.5 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:bg-stone-900/5 dark:border-white/10 dark:text-[#A39C92] dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !editTitle.trim()}
              className="btn-ink px-4 py-1.5 text-xs"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      draggable={canReorder}
      onDragStart={() => {
        if (canReorder) onDragStartItem?.(item.id);
      }}
      onDragOver={(e) => {
        if (canReorder) onDragOverItem?.(e, item.id);
      }}
      onDrop={(e) => {
        if (canReorder) {
          e.preventDefault();
          onDropItem?.(item.id);
        }
      }}
      onDragEnd={() => {
        if (canReorder) onDragEndItem?.();
      }}
      style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}
      className={`group relative overflow-hidden rounded-[20px] border px-4 py-3.5 transition-all duration-200 animate-rise-in ${
        isDragging ? "scale-[0.985] opacity-45" : ""
      } ${
        isDragOver
          ? "border-ember-500 ring-2 ring-ember-500/35 dark:border-ember-400"
          : dueStatus === "overdue"
            ? "border-ember-500/25 bg-gradient-to-r from-ember-500/[0.08] via-paper-elevated/90 to-paper-elevated/90 shadow-atelier-xs hover:border-ember-500/40 hover:shadow-atelier-sm dark:border-ember-400/25 dark:from-ember-500/[0.12] dark:via-obsidian-card/85 dark:to-obsidian-card/85 dark:shadow-obsidian-card"
            : item.isDone
              ? "border-stone-900/[0.05] bg-paper-elevated/45 opacity-75 hover:opacity-100 dark:border-white/[0.05] dark:bg-white/[0.02]"
              : "border-stone-900/[0.08] bg-paper-elevated/85 shadow-atelier-xs backdrop-blur-md hover:-translate-y-[1px] hover:border-stone-900/[0.15] hover:shadow-atelier-sm dark:border-[#FAF6F0]/[0.08] dark:bg-obsidian-card/80 dark:shadow-obsidian-card dark:hover:border-[#FAF6F0]/[0.15]"
      }`}
    >
      {/* Overdue Left Ember Stripe */}
      {dueStatus === "overdue" && (
        <span
          aria-hidden="true"
          className="absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full bg-ember-500"
        />
      )}

      <div className="flex items-start gap-3">
        {/* Drag Handle (shown when manual sort + editable) */}
        {canReorder && (
          <span
            title="Drag to reorder"
            aria-hidden="true"
            className="mt-1 -ml-1.5 hidden cursor-grab text-ink-muted/45 transition-colors hover:text-ink-muted active:cursor-grabbing sm:inline-flex dark:text-[#6E6860] dark:hover:text-[#A39C92]"
          >
            <GripVertical className="h-4 w-4" />
          </span>
        )}

        {/* Tactile Circular Checkbox with Animated SVG Draw & Burst */}
        <div className="relative mt-0.5 shrink-0">
          {justChecked && (
            <span
              aria-hidden="true"
              style={{ borderColor: accentColor }}
              className="pointer-events-none absolute inset-0 rounded-full border-2 animate-ring-burst"
            />
          )}
          <button
            type="button"
            role="checkbox"
            disabled={!canEdit}
            aria-checked={item.isDone}
            aria-label={
              item.isDone
                ? `Mark "${item.title}" as open`
                : `Mark "${item.title}" as done`
            }
            onClick={handleToggle}
            style={
              item.isDone
                ? {
                    backgroundColor: accentColor,
                    borderColor: accentColor,
                    boxShadow: `0 2px 10px ${accentColor}55`,
                  }
                : undefined
            }
            className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border-[1.75px] transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-45 ${
              item.isDone
                ? "text-white"
                : "border-stone-400/70 bg-paper-elevated hover:border-ember-500 hover:bg-ember-500/[0.06] dark:border-white/25 dark:bg-white/[0.03] dark:hover:border-ember-400"
            }`}
          >
            {item.isDone && (
              <svg
                viewBox="0 0 16 16"
                fill="none"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 4.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="24"
                  className="animate-check-draw"
                />
              </svg>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <p
            className={`text-[14.5px] font-medium leading-snug break-words transition-colors duration-200 ${
              item.isDone
                ? "text-ink-muted line-through decoration-stone-400/80 dark:text-[#6E6860] dark:decoration-[#6E6860]"
                : "text-ink dark:text-[#F5F1E8]"
            }`}
          >
            {item.title}
          </p>

          {item.notes && (
            <p
              className={`mt-1 text-xs leading-relaxed break-words ${
                item.isDone
                  ? "text-ink-muted/70 line-through dark:text-[#5C5750]"
                  : "text-ink-soft dark:text-[#9C958B]"
              }`}
            >
              {item.notes}
            </p>
          )}

          {/* Meta Pills: Priority, Due Date, Recurrence, Subtask Progress */}
          {(dueStatus !== "none" ||
            item.priority !== "medium" ||
            item.recurrence !== "none" ||
            totalSubtasks > 0) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {item.priority !== "medium" && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${PRIORITY_STYLES[item.priority].pill}`}
                >
                  <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                  {PRIORITY_STYLES[item.priority].label}
                </span>
              )}

              {dueStatus === "overdue" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-ember-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-ember-700 dark:bg-ember-500/20 dark:text-ember-300">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  Overdue · {dueLabel}
                </span>
              ) : dueStatus === "today" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-amber-800 dark:bg-amber-400/20 dark:text-amber-300">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  Due Today
                </span>
              ) : dueStatus === "completed" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink-muted dark:bg-white/[0.05] dark:text-[#6E6860]">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {dueLabel}
                </span>
              ) : dueStatus === "upcoming" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink-soft dark:bg-white/[0.06] dark:text-[#B5AEA4]">
                  <Calendar className="h-3 w-3" aria-hidden="true" />
                  {dueLabel}
                </span>
              ) : null}

              {item.recurrence !== "none" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 font-mono text-[10px] font-medium capitalize text-ink-soft dark:bg-white/[0.06] dark:text-[#B5AEA4]">
                  <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                  {item.recurrence}
                </span>
              )}

              {totalSubtasks > 0 && (
                <button
                  type="button"
                  onClick={() => setShowSubtasks((prev) => !prev)}
                  aria-expanded={showSubtasks}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums transition-colors ${
                    doneSubtasks === totalSubtasks
                      ? "bg-sage-500/15 text-sage-500 dark:bg-sage-400/20 dark:text-sage-400"
                      : "bg-stone-900/[0.06] text-ink-soft hover:bg-stone-900/10 dark:bg-white/[0.07] dark:text-[#C4BDB3] dark:hover:bg-white/15"
                  }`}
                >
                  {showSubtasks ? (
                    <ChevronDown className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3 w-3" aria-hidden="true" />
                  )}
                  <ListChecks className="h-3 w-3" aria-hidden="true" />
                  {doneSubtasks}/{totalSubtasks}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Hover / Focus Actions */}
        <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          {!item.isDone && onStartFocus && (
            <button
              type="button"
              onClick={() => onStartFocus(item)}
              title="Start Focus Timer on this task"
              aria-label={`Start Focus Timer for "${item.title}"`}
              className={`rounded-lg p-1.5 transition-colors ${
                isFocusedTask
                  ? "bg-ember-500/15 text-ember-600 dark:text-ember-300"
                  : "text-ink-muted hover:bg-stone-900/[0.06] hover:text-ember-600 dark:hover:bg-white/10 dark:hover:text-ember-300"
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSubtasks((prev) => !prev)}
            title="Subtasks checklist"
            aria-label={`Toggle subtasks for "${item.title}"`}
            aria-expanded={showSubtasks}
            className={`rounded-lg p-1.5 transition-colors ${
              showSubtasks
                ? "bg-stone-900/[0.08] text-ink dark:bg-white/15 dark:text-white"
                : "text-ink-muted hover:bg-stone-900/[0.06] hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          {canEdit && (
            <>
              <button
                type="button"
                onClick={startEditing}
                aria-label={`Edit "${item.title}"`}
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-stone-900/[0.06] hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={isDeleting}
                aria-label={`Delete "${item.title}"`}
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Expandable Nested Subtasks Checklist */}
      {showSubtasks && (
        <div className="mt-3 ml-8 border-t border-stone-900/[0.07] pt-3 animate-fade-in dark:border-white/[0.07]">
          {totalSubtasks > 0 && (
            <ul role="list" className="mb-2.5 space-y-1.5">
              {item.subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className="group/sub flex items-center justify-between gap-2 rounded-xl px-2 py-1 text-xs transition-colors hover:bg-stone-900/[0.03] dark:hover:bg-white/[0.03]"
                >
                  <button
                    type="button"
                    role="checkbox"
                    disabled={!canEdit}
                    aria-checked={sub.isDone}
                    onClick={() => void onToggleSubtask(item.id, sub)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left disabled:cursor-not-allowed"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        sub.isDone
                          ? "border-ember-500 bg-ember-500 text-white"
                          : "border-stone-400/70 bg-paper-elevated dark:border-white/25 dark:bg-white/[0.03]"
                      }`}
                    >
                      {sub.isDone && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </span>
                    <span
                      className={`truncate ${
                        sub.isDone
                          ? "text-ink-muted line-through dark:text-[#6E6860]"
                          : "text-ink dark:text-[#E5DFD5]"
                      }`}
                    >
                      {sub.title}
                    </span>
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => void onDeleteSubtask(item.id, sub.id)}
                      aria-label={`Delete subtask "${sub.title}"`}
                      className="rounded p-1 text-ink-muted opacity-70 transition-opacity hover:text-rose-600 sm:opacity-0 sm:group-hover/sub:opacity-100 dark:hover:text-rose-400"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {canEdit && (
            <form
              onSubmit={handleAddSubtaskSubmit}
              className="flex items-center gap-2"
            >
              <label htmlFor={`add-subtask-${item.id}`} className="sr-only">
                Add checklist step
              </label>
              <input
                id={`add-subtask-${item.id}`}
                type="text"
                value={newSubtaskTitle}
                onChange={(e) => setNewSubtaskTitle(e.target.value)}
                placeholder="Add a checklist step..."
                maxLength={200}
                className="block flex-1 rounded-xl border border-stone-900/10 bg-paper/70 px-2.5 py-1.5 text-xs text-ink placeholder-ink-muted focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#756F67]"
              />
              <button
                type="submit"
                disabled={isAddingSubtask || !newSubtaskTitle.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-stone-900/[0.08] px-2.5 py-1.5 text-[11px] font-semibold text-ink transition-colors hover:bg-ember-500 hover:text-white disabled:opacity-40 dark:bg-white/[0.08] dark:text-[#FAF7F2] dark:hover:bg-ember-500"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                Add
              </button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}
