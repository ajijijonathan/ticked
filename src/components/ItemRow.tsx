"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Calendar, Pencil, Trash2, X } from "lucide-react";
import {
  formatDueDateLabel,
  getDueStatus,
  toDateInputValue,
} from "@/lib/dates";
import type { ItemDTO } from "@/lib/types";

interface ItemRowProps {
  item: ItemDTO;
  index?: number;
  accentColor?: string;
  onToggleDone: (item: ItemDTO) => Promise<void>;
  onUpdateItem: (
    itemId: string,
    updates: { title: string; notes: string | null; dueDate: string | null }
  ) => Promise<boolean>;
  onDeleteItem: (item: ItemDTO) => Promise<void>;
}

export function ItemRow({
  item,
  index = 0,
  accentColor = "#d95d39",
  onToggleDone,
  onUpdateItem,
  onDeleteItem,
}: ItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(item.title);
  const [editNotes, setEditNotes] = useState(item.notes ?? "");
  const [editDueDate, setEditDueDate] = useState(toDateInputValue(item.dueDate));
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [justChecked, setJustChecked] = useState(false);
  const checkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (checkTimerRef.current) clearTimeout(checkTimerRef.current);
    };
  }, []);

  const dueStatus = getDueStatus(item.dueDate, item.isDone);
  const dueLabel = formatDueDateLabel(item.dueDate);

  const startEditing = () => {
    setEditTitle(item.title);
    setEditNotes(item.notes ?? "");
    setEditDueDate(toDateInputValue(item.dueDate));
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
  };

  const handleToggle = () => {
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
    });
    setIsSaving(false);
    if (ok) {
      setIsEditing(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDeleteItem(item);
    setIsDeleting(false);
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
      style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}
      className={`group relative flex items-start gap-3.5 overflow-hidden rounded-[20px] border px-4 py-3.5 transition-all duration-200 animate-rise-in ${
        dueStatus === "overdue"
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
          className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-ember-500"
        />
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
          className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border-[1.75px] transition-all duration-200 ${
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

        {dueStatus !== "none" && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-ink-soft dark:bg-white/[0.06] dark:text-[#B5AEA4]">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {dueLabel}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hover / Focus Actions */}
      <div className="flex shrink-0 items-center gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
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
      </div>
    </li>
  );
}
