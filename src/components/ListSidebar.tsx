"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  FolderPlus,
  LayoutGrid,
  Pencil,
  Plus,
  Sun,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { getDueStatus, isDueWithinNext7Days } from "@/lib/dates";
import {
  LIST_COLORS,
  type ListWithItemsDTO,
  type WorkspaceView,
} from "@/lib/types";
import { RadialProgress } from "./RadialProgress";

interface ListSidebarProps {
  lists: ListWithItemsDTO[];
  activeView: WorkspaceView;
  activeListId: string | null;
  createTrigger?: number;
  onSelectView: (view: Exclude<WorkspaceView, "list">) => void;
  onSelectList: (listId: string) => void;
  onCreateList: (title: string, color: string) => Promise<boolean>;
  onRenameList: (
    listId: string,
    title: string,
    color: string
  ) => Promise<boolean>;
  onRequestDeleteList: (list: ListWithItemsDTO) => void;
  onRequestShareList: (list: ListWithItemsDTO) => void;
}

export function ListSidebar({
  lists,
  activeView,
  activeListId,
  createTrigger = 0,
  onSelectView,
  onSelectList,
  onCreateList,
  onRenameList,
  onRequestDeleteList,
  onRequestShareList,
}: ListSidebarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newColor, setNewColor] = useState<string>(LIST_COLORS[0].value);
  const [isCreating, setIsCreating] = useState(false);

  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editColor, setEditColor] = useState<string>(LIST_COLORS[0].value);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  useEffect(() => {
    if (createTrigger > 0) {
      setIsAdding(true);
    }
  }, [createTrigger]);

  const { totalItems, totalOpen, totalDone, completionPct, myDayCount, upcomingCount } =
    useMemo(() => {
      let all = 0;
      let open = 0;
      let myDay = 0;
      let upcoming = 0;

      for (const list of lists) {
        for (const item of list.items) {
          all += 1;
          if (!item.isDone) {
            open += 1;
            const status = getDueStatus(item.dueDate, false);
            if (status === "overdue" || status === "today") {
              myDay += 1;
            }
            if (isDueWithinNext7Days(item.dueDate, false)) {
              upcoming += 1;
            }
          }
        }
      }

      const done = all - open;
      const pct = all > 0 ? Math.round((done / all) * 100) : 0;
      return {
        totalItems: all,
        totalOpen: open,
        totalDone: done,
        completionPct: pct,
        myDayCount: myDay,
        upcomingCount: upcoming,
      };
    }, [lists]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setIsCreating(true);
    const ok = await onCreateList(trimmed, newColor);
    setIsCreating(false);
    if (ok) {
      setNewTitle("");
      setNewColor(LIST_COLORS[0].value);
      setIsAdding(false);
    }
  };

  const startEdit = (list: ListWithItemsDTO) => {
    setEditingListId(list.id);
    setEditTitle(list.title);
    setEditColor(list.color);
  };

  const cancelEdit = () => {
    setEditingListId(null);
    setEditTitle("");
  };

  const saveEdit = async (listId: string) => {
    const trimmed = editTitle.trim();
    if (!trimmed) return;
    setIsSavingEdit(true);
    const ok = await onRenameList(listId, trimmed, editColor);
    setIsSavingEdit(false);
    if (ok) {
      setEditingListId(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Daily Pulse Summary Ring */}
      <div className="p-4 pb-3">
        <div className="flex items-center gap-3.5 rounded-2xl border border-stone-900/[0.07] bg-paper/70 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.03]">
          <RadialProgress
            percentage={completionPct}
            size={46}
            strokeWidth={4}
            color="#D95D39"
            label="Overall workspace completion"
          />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
              Daily pulse
            </p>
            <p className="mt-0.5 text-sm font-semibold text-ink dark:text-[#FAF7F2]">
              <span className="tabular-nums">{totalOpen}</span>{" "}
              {totalOpen === 1 ? "task" : "tasks"} open
            </p>
            <p className="text-[11px] text-ink-muted dark:text-[#8E877E]">
              <span className="font-mono tabular-nums">
                {totalDone}/{totalItems}
              </span>{" "}
              completed
            </p>
          </div>
        </div>
      </div>

      {/* Smart Cross-List Views */}
      <div className="space-y-1 px-3 pb-2" role="navigation" aria-label="Smart views">
        <button
          type="button"
          onClick={() => onSelectView("overview")}
          aria-current={activeView === "overview" ? "page" : undefined}
          className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 ${
            activeView === "overview"
              ? "border-stone-900/[0.1] bg-paper-elevated text-ink shadow-atelier-xs dark:border-white/[0.12] dark:bg-white/[0.09] dark:text-[#FAF7F2]"
              : "border-transparent text-ink-soft hover:bg-stone-900/[0.04] hover:text-ink dark:text-[#A39C92] dark:hover:bg-white/[0.04] dark:hover:text-[#FAF7F2]"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <LayoutGrid
              className={`h-4 w-4 ${
                activeView === "overview"
                  ? "text-ember-600 dark:text-ember-400"
                  : "text-ink-muted"
              }`}
              aria-hidden="true"
            />
            <span
              className={`text-sm ${
                activeView === "overview" ? "font-semibold" : "font-medium"
              }`}
            >
              Overview
            </span>
          </span>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted dark:text-[#8E877E]">
            Studio
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("my-day")}
          aria-current={activeView === "my-day" ? "page" : undefined}
          className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 ${
            activeView === "my-day"
              ? "border-stone-900/[0.1] bg-paper-elevated text-ink shadow-atelier-xs dark:border-white/[0.12] dark:bg-white/[0.09] dark:text-[#FAF7F2]"
              : "border-transparent text-ink-soft hover:bg-stone-900/[0.04] hover:text-ink dark:text-[#A39C92] dark:hover:bg-white/[0.04] dark:hover:text-[#FAF7F2]"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Sun
              className={`h-4 w-4 ${
                activeView === "my-day"
                  ? "text-ember-600 dark:text-ember-400"
                  : "text-amber-600/80 dark:text-amber-400/80"
              }`}
              aria-hidden="true"
            />
            <span
              className={`text-sm ${
                activeView === "my-day" ? "font-semibold" : "font-medium"
              }`}
            >
              My Day
            </span>
          </span>
          <span
            className={`min-w-[1.5rem] rounded-full px-2 py-0.5 text-center font-mono text-[11px] font-semibold tabular-nums ${
              activeView === "my-day"
                ? "bg-ember-500 text-white"
                : myDayCount > 0
                  ? "bg-ember-500/15 text-ember-700 dark:bg-ember-400/20 dark:text-ember-300"
                  : "bg-stone-900/[0.06] text-ink-muted dark:bg-white/[0.06] dark:text-[#8E877E]"
            }`}
          >
            {myDayCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView("upcoming")}
          aria-current={activeView === "upcoming" ? "page" : undefined}
          className={`flex w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2 text-left transition-all duration-200 ${
            activeView === "upcoming"
              ? "border-stone-900/[0.1] bg-paper-elevated text-ink shadow-atelier-xs dark:border-white/[0.12] dark:bg-white/[0.09] dark:text-[#FAF7F2]"
              : "border-transparent text-ink-soft hover:bg-stone-900/[0.04] hover:text-ink dark:text-[#A39C92] dark:hover:bg-white/[0.04] dark:hover:text-[#FAF7F2]"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <CalendarDays
              className={`h-4 w-4 ${
                activeView === "upcoming"
                  ? "text-ember-600 dark:text-ember-400"
                  : "text-sage-500/85 dark:text-sage-400/85"
              }`}
              aria-hidden="true"
            />
            <span
              className={`text-sm ${
                activeView === "upcoming" ? "font-semibold" : "font-medium"
              }`}
            >
              Upcoming
            </span>
          </span>
          <span
            className={`min-w-[1.5rem] rounded-full px-2 py-0.5 text-center font-mono text-[11px] font-semibold tabular-nums ${
              activeView === "upcoming"
                ? "bg-ink text-[#FAF7F2] dark:bg-[#F5F1E8] dark:text-[#12110F]"
                : "bg-stone-900/[0.06] text-ink-soft dark:bg-white/[0.06] dark:text-[#A39C92]"
            }`}
          >
            {upcomingCount}
          </span>
        </button>
      </div>

      {/* Collections Header */}
      <div className="flex items-center justify-between px-4 pb-2 pt-2">
        <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted dark:text-[#7E786F]">
          Collections ({lists.length})
        </h2>
        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          aria-expanded={isAdding}
          aria-label="Create a new list"
          className="inline-flex items-center gap-1 rounded-xl border border-stone-900/10 bg-paper-elevated px-2.5 py-1 text-xs font-semibold text-ink shadow-atelier-xs transition-all hover:border-ember-500/40 hover:text-ember-600 active:scale-[0.97] dark:border-white/10 dark:bg-white/[0.06] dark:text-[#F5F1E8] dark:hover:border-ember-400/40 dark:hover:text-ember-300"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New
        </button>
      </div>

      {/* Inline New List Composer */}
      {isAdding && (
        <form
          onSubmit={handleCreateSubmit}
          aria-label="Create new list"
          className="mx-3 mb-3 rounded-2xl border border-ember-500/30 bg-paper-elevated p-3.5 shadow-atelier-md animate-fade-in dark:border-ember-400/30 dark:bg-obsidian-elevated"
        >
          <label htmlFor="new-list-title" className="sr-only">
            List name
          </label>
          <input
            id="new-list-title"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setIsAdding(false);
                setNewTitle("");
              }
            }}
            placeholder="Collection name..."
            maxLength={100}
            autoFocus
            required
            className="block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-2 text-sm text-ink placeholder-ink-muted focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/10 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#6F6961]"
          />

          <div
            className="mt-3 flex items-center gap-2"
            role="radiogroup"
            aria-label="List accent color"
          >
            {LIST_COLORS.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                role="radio"
                aria-checked={newColor === swatch.value}
                aria-label={`${swatch.name} color`}
                onClick={() => setNewColor(swatch.value)}
                style={{ backgroundColor: swatch.value }}
                className={`h-5 w-5 rounded-full transition-all ${
                  newColor === swatch.value
                    ? "scale-110 ring-2 ring-ink ring-offset-2 ring-offset-paper-elevated dark:ring-[#FAF7F2] dark:ring-offset-obsidian-elevated"
                    : "opacity-70 hover:scale-105 hover:opacity-100"
                }`}
              />
            ))}
          </div>

          <div className="mt-3.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewTitle("");
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-soft hover:bg-stone-900/5 dark:text-[#9C958B] dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || !newTitle.trim()}
              className="btn-ink px-3 py-1.5 text-xs"
            >
              {isCreating ? "Creating..." : "Create"}
            </button>
          </div>
        </form>
      )}

      {/* List Navigation */}
      <nav aria-label="Task lists" className="flex-1 overflow-y-auto px-3 pb-4">
        {lists.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-stone-900/15 p-6 text-center dark:border-white/10">
            <FolderPlus
              className="mx-auto h-6 w-6 text-ink-muted"
              aria-hidden="true"
            />
            <p className="mt-2.5 text-sm font-semibold text-ink dark:text-[#F5F1E8]">
              No collections yet
            </p>
            <p className="mt-1 text-xs text-ink-muted dark:text-[#8E877E]">
              Create your first list to begin.
            </p>
          </div>
        ) : (
          <ul role="list" className="space-y-1">
            {lists.map((list) => {
              const isActive =
                activeView === "list" && list.id === activeListId;
              const isEditing = editingListId === list.id;
              const openCount = list.items.filter((i) => !i.isDone).length;
              const overdueCount = list.items.filter(
                (i) => getDueStatus(i.dueDate, i.isDone) === "overdue"
              ).length;
              const isShared = !list.isOwner || list.shares.length > 0;

              if (isEditing) {
                return (
                  <li
                    key={list.id}
                    className="rounded-2xl border border-ember-500/35 bg-paper-elevated p-3 shadow-atelier-md dark:border-ember-400/35 dark:bg-obsidian-elevated"
                  >
                    <label htmlFor={`edit-list-${list.id}`} className="sr-only">
                      Rename list
                    </label>
                    <input
                      id={`edit-list-${list.id}`}
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void saveEdit(list.id);
                        } else if (e.key === "Escape") {
                          e.preventDefault();
                          cancelEdit();
                        }
                      }}
                      maxLength={100}
                      autoFocus
                      className="block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-2.5 py-1.5 text-sm text-ink focus:border-ember-500/70 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2]"
                    />
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1.5"
                        role="radiogroup"
                        aria-label="List color"
                      >
                        {LIST_COLORS.map((swatch) => (
                          <button
                            key={swatch.value}
                            type="button"
                            role="radio"
                            aria-checked={editColor === swatch.value}
                            aria-label={swatch.name}
                            onClick={() => setEditColor(swatch.value)}
                            style={{ backgroundColor: swatch.value }}
                            className={`h-4 w-4 rounded-full transition-transform ${
                              editColor === swatch.value
                                ? "scale-110 ring-2 ring-ink ring-offset-1 dark:ring-white dark:ring-offset-obsidian-elevated"
                                : "opacity-65 hover:opacity-100"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={isSavingEdit}
                          aria-label="Cancel renaming list"
                          className="rounded-lg p-1.5 text-ink-soft hover:bg-stone-900/5 dark:text-[#9C958B] dark:hover:bg-white/10"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEdit(list.id)}
                          disabled={isSavingEdit || !editTitle.trim()}
                          aria-label="Save list name"
                          className="rounded-lg bg-ink p-1.5 text-[#FAF7F2] hover:bg-ember-600 disabled:opacity-50 dark:bg-[#F5F1E8] dark:text-[#12110F]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              }

              return (
                <li key={list.id} className="group relative">
                  <div
                    className={`relative flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition-all duration-200 ${
                      isActive
                        ? "border-stone-900/[0.09] bg-paper-elevated text-ink shadow-atelier-xs dark:border-white/[0.11] dark:bg-white/[0.08] dark:text-[#FAF7F2]"
                        : "border-transparent text-ink-soft hover:bg-stone-900/[0.04] hover:text-ink dark:text-[#A39C92] dark:hover:bg-white/[0.04] dark:hover:text-[#FAF7F2]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectList(list.id)}
                      aria-current={isActive ? "page" : undefined}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full transition-all duration-300"
                        style={{
                          backgroundColor: list.color,
                          boxShadow: isActive
                            ? `0 0 12px ${list.color}95`
                            : undefined,
                        }}
                        aria-hidden="true"
                      />
                      <span
                        className={`truncate text-sm ${
                          isActive ? "font-semibold" : "font-medium"
                        }`}
                      >
                        {list.title}
                      </span>
                      {isShared && (
                        <span
                          title={
                            list.isOwner
                              ? `Shared with ${list.shares.length}`
                              : `Shared by ${list.ownerName ?? list.ownerEmail}`
                          }
                          className="inline-flex shrink-0 items-center text-ink-muted dark:text-[#8E877E]"
                        >
                          <Users className="h-3 w-3" aria-hidden="true" />
                        </span>
                      )}
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {overdueCount > 0 && (
                        <span
                          title={`${overdueCount} overdue`}
                          aria-label={`${overdueCount} overdue`}
                          className="h-2 w-2 rounded-full bg-ember-500 ring-2 ring-ember-500/25"
                        />
                      )}
                      <span
                        aria-label={`${openCount} open items`}
                        className={`min-w-[1.5rem] rounded-full px-2 py-0.5 text-center font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                          isActive
                            ? "bg-ink text-[#FAF7F2] dark:bg-[#F5F1E8] dark:text-[#12110F]"
                            : "bg-stone-900/[0.06] text-ink-soft dark:bg-white/[0.06] dark:text-[#A39C92]"
                        }`}
                      >
                        {openCount}
                      </span>

                      <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => onRequestShareList(list)}
                          aria-label={`Share settings for ${list.title}`}
                          className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/[0.07] hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {list.isOwner && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(list)}
                              aria-label={`Rename list ${list.title}`}
                              className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/[0.07] hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRequestDeleteList(list)}
                              aria-label={`Delete list ${list.title}`}
                              className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </div>
  );
}
