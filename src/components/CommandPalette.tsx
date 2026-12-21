"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  Compass,
  FolderPlus,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Sunset,
  Timer,
  X,
} from "lucide-react";
import { parseNaturalTask } from "@/lib/naturalTaskParser";
import type {
  ItemDTO,
  ListWithItemsDTO,
  Priority,
  Recurrence,
  WorkspaceView,
} from "@/lib/types";
import { useTheme } from "./ThemeProvider";

export interface QuickCapturePayload {
  title: string;
  dueDate?: string | null;
  priority?: Priority;
  recurrence?: Recurrence;
}

interface CommandPaletteProps {
  open: boolean;
  lists: ListWithItemsDTO[];
  activeListId: string | null;
  onClose: () => void;
  onSelectView: (view: Exclude<WorkspaceView, "list">) => void;
  onSelectList: (listId: string) => void;
  onQuickCaptureTask: (
    listId: string,
    payload: QuickCapturePayload
  ) => Promise<void>;
  onQuickCreateList: () => void;
  onOpenSettings: () => void;
  onOpenShutdown: () => void;
  onOpenWalkthrough: () => void;
  onStartFocus: (item: ItemDTO, listTitle: string) => void;
}

interface PaletteCommand {
  id: string;
  section: "Quick Capture" | "Navigation" | "Collections" | "Tasks" | "Actions";
  title: string;
  subtitle?: string;
  color?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  lists,
  activeListId,
  onClose,
  onSelectView,
  onSelectList,
  onQuickCaptureTask,
  onQuickCreateList,
  onOpenSettings,
  onOpenShutdown,
  onOpenWalkthrough,
  onStartFocus,
}: CommandPaletteProps) {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedIndex(0);
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  const editableLists = useMemo(
    () => lists.filter((l) => l.accessRole !== "viewer"),
    [lists]
  );

  const defaultCaptureList = useMemo(() => {
    const activeEditable = editableLists.find((l) => l.id === activeListId);
    return activeEditable ?? editableLists[0] ?? null;
  }, [editableLists, activeListId]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const q = query.trim().toLowerCase();
    const out: PaletteCommand[] = [];

    // 1. Instant Natural-Language Quick-Capture when user types a phrase
    if (query.trim().length > 0 && defaultCaptureList) {
      const parsed = parseNaturalTask(query);
      const tokenSummaryParts: string[] = [];
      if (parsed.dueDateLabel) tokenSummaryParts.push(parsed.dueDateLabel);
      if (parsed.priority) tokenSummaryParts.push(`${parsed.priority} priority`);
      if (parsed.recurrence) tokenSummaryParts.push(parsed.recurrence);

      const subtitle =
        tokenSummaryParts.length > 0
          ? `${defaultCaptureList.title} · ${tokenSummaryParts.join(" · ")}`
          : `Capture into ${defaultCaptureList.title}`;

      out.push({
        id: "quick-capture",
        section: "Quick Capture",
        title: `Add "${parsed.cleanTitle}"`,
        subtitle,
        color: defaultCaptureList.color,
        icon: <Plus className="h-4 w-4 text-ember-600 dark:text-ember-400" />,
        onSelect: () => {
          onClose();
          void onQuickCaptureTask(defaultCaptureList.id, {
            title: parsed.cleanTitle,
            dueDate: parsed.dueDate,
            priority: parsed.priority ?? "medium",
            recurrence: parsed.recurrence ?? "none",
          });
        },
      });
    }

    // 2. Smart Views & Navigation
    const navItems: PaletteCommand[] = [
      {
        id: "nav-overview",
        section: "Navigation",
        title: "Overview Studio",
        subtitle: "Dashboard, weekly momentum & collections",
        icon: <LayoutGrid className="h-4 w-4 text-ink-muted" />,
        onSelect: () => {
          onSelectView("overview");
          onClose();
        },
      },
      {
        id: "nav-my-day",
        section: "Navigation",
        title: "My Day",
        subtitle: "Overdue & due today across all lists",
        icon: <Sun className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
        onSelect: () => {
          onSelectView("my-day");
          onClose();
        },
      },
      {
        id: "nav-upcoming",
        section: "Navigation",
        title: "Upcoming (Next 7 Days)",
        subtitle: "Tasks scheduled for the week ahead",
        icon: (
          <CalendarDays className="h-4 w-4 text-sage-500 dark:text-sage-400" />
        ),
        onSelect: () => {
          onSelectView("upcoming");
          onClose();
        },
      },
    ];

    for (const nav of navItems) {
      if (
        !q ||
        nav.title.toLowerCase().includes(q) ||
        (nav.subtitle?.toLowerCase().includes(q) ?? false)
      ) {
        out.push(nav);
      }
    }

    // 3. Collections
    for (const list of lists) {
      if (!q || list.title.toLowerCase().includes(q)) {
        const openCount = list.items.filter((i) => !i.isDone).length;
        out.push({
          id: `list-${list.id}`,
          section: "Collections",
          title: list.title,
          subtitle: `${openCount} open · ${list.items.length} total`,
          color: list.color,
          icon: (
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: list.color }}
            />
          ),
          onSelect: () => {
            onSelectList(list.id);
            onClose();
          },
        });
      }
    }

    // 4. Tasks search (global across every list!)
    let taskMatches = 0;
    for (const list of lists) {
      for (const item of list.items) {
        if (taskMatches >= 12) break;
        const hay = `${item.title} ${item.notes ?? ""} ${list.title}`.toLowerCase();
        if (q && !hay.includes(q)) continue;
        if (!q && item.isDone) continue;
        taskMatches += 1;
        out.push({
          id: `item-${item.id}`,
          section: "Tasks",
          title: item.title,
          subtitle: `${list.title}${item.isDone ? " · Done" : ""}${item.priority !== "medium" ? ` · ${item.priority}` : ""}`,
          icon: item.isDone ? (
            <Check className="h-4 w-4 text-sage-500" />
          ) : (
            <Timer className="h-4 w-4 text-ink-muted" />
          ),
          onSelect: () => {
            onSelectList(list.id);
            if (!item.isDone) {
              onStartFocus(item, list.title);
            }
            onClose();
          },
        });
      }
    }

    // 5. Workspace Actions
    const actions: PaletteCommand[] = [
      {
        id: "act-shutdown",
        section: "Actions",
        title: "Evening Shutdown Ritual",
        subtitle: "Review today's wins & roll unfinished tasks to tomorrow",
        icon: <Sunset className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
        onSelect: () => {
          onClose();
          onOpenShutdown();
        },
      },
      {
        id: "act-new-list",
        section: "Actions",
        title: "Create New Collection",
        subtitle: "Add a color-coded list",
        icon: <FolderPlus className="h-4 w-4 text-ember-600 dark:text-ember-400" />,
        onSelect: () => {
          onClose();
          onQuickCreateList();
        },
      },
      {
        id: "act-theme",
        section: "Actions",
        title:
          theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
        subtitle: "Toggle appearance theme",
        icon:
          theme === "dark" ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-ink-soft" />
          ),
        onSelect: () => {
          toggleTheme();
          onClose();
        },
      },
      {
        id: "act-settings",
        section: "Actions",
        title: "Account Settings, Reminders & Export",
        subtitle: "Profile, password, notifications, Markdown/CSV/JSON export",
        icon: <Settings className="h-4 w-4 text-ink-muted" />,
        onSelect: () => {
          onClose();
          onOpenSettings();
        },
      },
      {
        id: "act-walkthrough",
        section: "Actions",
        title: "Replay Welcome Walkthrough",
        subtitle: "Take the optional 30-second tour of Ticked",
        icon: <Compass className="h-4 w-4 text-ember-600 dark:text-ember-400" />,
        onSelect: () => {
          onClose();
          onOpenWalkthrough();
        },
      },
    ];

    for (const act of actions) {
      if (
        !q ||
        act.title.toLowerCase().includes(q) ||
        (act.subtitle?.toLowerCase().includes(q) ?? false)
      ) {
        out.push(act);
      }
    }

    return out;
  }, [
    query,
    defaultCaptureList,
    lists,
    theme,
    toggleTheme,
    onClose,
    onSelectView,
    onSelectList,
    onQuickCaptureTask,
    onQuickCreateList,
    onOpenSettings,
    onOpenShutdown,
    onOpenWalkthrough,
    onStartFocus,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((idx) =>
          commands.length === 0 ? 0 : (idx + 1) % commands.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((idx) =>
          commands.length === 0
            ? 0
            : (idx - 1 + commands.length) % commands.length
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        commands[selectedIndex]?.onSelect();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, commands, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-obsidian/65 px-4 pt-[12vh] backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-[26px] border border-stone-900/15 bg-paper-elevated shadow-atelier-lg animate-fade-in dark:border-white/15 dark:bg-obsidian-card dark:shadow-obsidian-card"
      >
        {/* Search & Capture Bar */}
        <div className="flex items-center gap-3 border-b border-stone-900/[0.08] px-4 py-3.5 dark:border-white/[0.08]">
          <Search className="h-4 w-4 shrink-0 text-ember-500" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search or capture (e.g. "Pay rent tomorrow !high monthly")...'
            className="block flex-1 bg-transparent text-sm text-ink placeholder-ink-muted focus:outline-none dark:text-[#FAF7F2] dark:placeholder-[#7A746B]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-ink-muted hover:bg-stone-900/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[55vh] overflow-y-auto p-2">
          {commands.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-ink-muted dark:text-[#8E877E]">
              No matching tasks, collections, or actions.
            </p>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {commands.map((cmd, idx) => {
                const isSelected = idx === selectedIndex;
                const prevSection = idx > 0 ? commands[idx - 1].section : null;
                const showSectionHeader = cmd.section !== prevSection;

                return (
                  <React.Fragment key={cmd.id}>
                    {showSectionHeader && (
                      <li
                        aria-hidden="true"
                        className="px-3 pb-1 pt-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted first:pt-1 dark:text-[#7E786F]"
                      >
                        {cmd.section}
                      </li>
                    )}
                    <li role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={cmd.onSelect}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          isSelected
                            ? "bg-ember-500/[0.12] text-ink dark:bg-ember-400/15 dark:text-[#FAF7F2]"
                            : "text-ink-soft hover:bg-stone-900/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/[0.04]"
                        }`}
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-stone-900/[0.05] dark:bg-white/[0.06]">
                          {cmd.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink dark:text-[#FAF7F2]">
                            {cmd.title}
                          </span>
                          {cmd.subtitle && (
                            <span className="block truncate text-[11px] text-ink-muted dark:text-[#8E877E]">
                              {cmd.subtitle}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-stone-900/[0.07] px-4 py-2 font-mono text-[10px] text-ink-muted dark:border-white/[0.07] dark:text-[#7E786F]">
          <span>↑↓ navigate · ↵ select</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
