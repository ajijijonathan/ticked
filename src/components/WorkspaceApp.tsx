"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ListTodo,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { getDueStatus } from "@/lib/dates";
import type {
  ItemDTO,
  ListWithItemsDTO,
  StatusFilter,
  UserSummary,
} from "@/lib/types";
import { AmbientCanvas } from "./AmbientCanvas";
import { ConfirmModal } from "./ConfirmModal";
import { DashboardOverview } from "./DashboardOverview";
import { FocusRail } from "./FocusRail";
import { TickedBrand } from "./TickedLogo";
import { ItemRow } from "./ItemRow";
import { ListSidebar } from "./ListSidebar";
import { PwaInstallButton } from "./PwaManager";
import { RadialProgress } from "./RadialProgress";
import { ThemeToggle } from "./ThemeProvider";
import { useToast } from "./ToastProvider";

interface WorkspaceAppProps {
  user: UserSummary;
  initialLists: ListWithItemsDTO[];
}

function getInitials(name: string | null, email: string): string {
  if (name && name.trim().length > 0) {
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function WorkspaceApp({ user, initialLists }: WorkspaceAppProps) {
  const router = useRouter();
  const { showError, showSuccess } = useToast();

  const [lists, setLists] = useState<ListWithItemsDTO[]>(initialLists);
  const [activeView, setActiveView] = useState<"overview" | "list">("overview");
  const [activeListId, setActiveListId] = useState<string | null>(
    initialLists[0]?.id ?? null
  );
  const [createTrigger, setCreateTrigger] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Add item form state
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemDueDate, setNewItemDueDate] = useState("");
  const [newItemNotes, setNewItemNotes] = useState("");
  const [showNotesField, setShowNotesField] = useState(false);
  const [isAddingItem, setIsAddingItem] = useState(false);

  // Header inline rename state
  const [isRenamingHeader, setIsRenamingHeader] = useState(false);
  const [headerTitleDraft, setHeaderTitleDraft] = useState("");

  // Delete confirmation modal state
  const [listToDelete, setListToDelete] = useState<ListWithItemsDTO | null>(null);
  const [isDeletingList, setIsDeletingList] = useState(false);

  // Logout & live screen reader announcement
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [greeting, setGreeting] = useState("Welcome");
  const [dateStamp, setDateStamp] = useState("");

  const addItemInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setGreeting(getTimeGreeting());
    try {
      setDateStamp(
        new Intl.DateTimeFormat("en-US", {
          weekday: "long",
          month: "short",
          day: "numeric",
        }).format(new Date())
      );
    } catch {
      setDateStamp("");
    }
  }, []);

  const announce = useCallback((text: string) => {
    setAnnouncement("");
    window.requestAnimationFrame(() => setAnnouncement(text));
  }, []);

  const activeList = useMemo(
    () => lists.find((l) => l.id === activeListId) ?? null,
    [lists, activeListId]
  );

  const openList = useCallback((id: string) => {
    setActiveListId(id);
    setActiveView("list");
    setIsRenamingHeader(false);
    setSearchQuery("");
    setMobileMenuOpen(false);
  }, []);

  const openOverview = useCallback(() => {
    setActiveView("overview");
    setIsRenamingHeader(false);
    setMobileMenuOpen(false);
  }, []);

  const triggerQuickCreateList = useCallback(() => {
    setCreateTrigger((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileMenuOpen(true);
    }
  }, []);

  // Keyboard shortcuts: "/" focuses add item input (in list view), Escape closes mobile drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
        return;
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        if (activeView === "list") {
          e.preventDefault();
          addItemInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, activeView]);

  const workspaceTotals = useMemo(() => {
    let open = 0;
    let overdue = 0;
    for (const list of lists) {
      for (const item of list.items) {
        if (!item.isDone) {
          open += 1;
          if (getDueStatus(item.dueDate, false) === "overdue") {
            overdue += 1;
          }
        }
      }
    }
    return { open, overdue };
  }, [lists]);

  const activeStats = useMemo(() => {
    if (!activeList) {
      return { all: 0, open: 0, done: 0, overdue: 0, pct: 0 };
    }
    let open = 0;
    let done = 0;
    let overdue = 0;
    for (const item of activeList.items) {
      if (item.isDone) {
        done += 1;
      } else {
        open += 1;
        if (getDueStatus(item.dueDate, false) === "overdue") {
          overdue += 1;
        }
      }
    }
    const all = activeList.items.length;
    const pct = all > 0 ? Math.round((done / all) * 100) : 0;
    return { all, open, done, overdue, pct };
  }, [activeList]);

  const filteredItems = useMemo(() => {
    if (!activeList) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeList.items.filter((item) => {
      if (statusFilter === "open" && item.isDone) return false;
      if (statusFilter === "done" && !item.isDone) return false;
      if (q) {
        const hay = `${item.title} ${item.notes ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeList, statusFilter, searchQuery]);

  // --- List CRUD ---
  const handleCreateList = async (
    title: string,
    color: string
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, color }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to create list.");
        return false;
      }
      const created: ListWithItemsDTO = data.list;
      setLists((prev) => [...prev, created]);
      setActiveListId(created.id);
      setActiveView("list");
      setStatusFilter("all");
      setSearchQuery("");
      setMobileMenuOpen(false);
      showSuccess(`Created "${created.title}".`);
      announce(`Created list ${created.title}`);
      return true;
    } catch {
      showError("Network error while creating list.");
      return false;
    }
  };

  const handleRenameList = async (
    listId: string,
    title: string,
    color: string
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/lists/${listId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, color }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to update list.");
        return false;
      }
      const updated: ListWithItemsDTO = data.list;
      setLists((prev) => prev.map((l) => (l.id === listId ? updated : l)));
      showSuccess(`Renamed to "${updated.title}".`);
      announce(`Renamed list to ${updated.title}`);
      return true;
    } catch {
      showError("Network error while updating list.");
      return false;
    }
  };

  const confirmDeleteList = async () => {
    if (!listToDelete) return;
    setIsDeletingList(true);
    const target = listToDelete;
    try {
      const res = await fetch(`/api/lists/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to delete list.");
        setIsDeletingList(false);
        return;
      }

      const remaining = lists.filter((l) => l.id !== target.id);
      setLists(remaining);
      if (activeListId === target.id) {
        setActiveListId(remaining[0]?.id ?? null);
        if (remaining.length === 0) {
          setActiveView("overview");
        }
      }
      setListToDelete(null);
      setIsDeletingList(false);
      showSuccess(`Deleted "${target.title}".`);
      announce(`Deleted list ${target.title}`);
    } catch {
      showError("Network error while deleting list.");
      setIsDeletingList(false);
    }
  };

  // --- Item CRUD ---
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList) return;
    const trimmed = newItemTitle.trim();
    if (!trimmed) return;

    setIsAddingItem(true);
    try {
      const res = await fetch(`/api/lists/${activeList.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: trimmed,
          notes: newItemNotes.trim() || null,
          dueDate: newItemDueDate || null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to add item.");
        setIsAddingItem(false);
        return;
      }

      const created: ItemDTO = data.item;
      setLists((prev) =>
        prev.map((l) =>
          l.id === activeList.id ? { ...l, items: [created, ...l.items] } : l
        )
      );
      setNewItemTitle("");
      setNewItemDueDate("");
      setNewItemNotes("");
      setShowNotesField(false);
      setIsAddingItem(false);
      announce(`Added task ${created.title}`);
      addItemInputRef.current?.focus();
    } catch {
      showError("Network error while adding item.");
      setIsAddingItem(false);
    }
  };

  const handleToggleDone = async (item: ItemDTO) => {
    const nextDone = !item.isDone;
    setLists((prev) =>
      prev.map((l) =>
        l.id === item.listId
          ? {
              ...l,
              items: l.items.map((i) =>
                i.id === item.id ? { ...i, isDone: nextDone } : i
              ),
            }
          : l
      )
    );

    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDone: nextDone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to update task status.");
      }
      const updated: ItemDTO = data.item;
      setLists((prev) =>
        prev.map((l) =>
          l.id === item.listId
            ? {
                ...l,
                items: l.items.map((i) => (i.id === item.id ? updated : i)),
              }
            : l
        )
      );
      announce(
        nextDone
          ? `Marked "${item.title}" as done`
          : `Marked "${item.title}" as open`
      );
    } catch (err) {
      setLists((prev) =>
        prev.map((l) =>
          l.id === item.listId
            ? {
                ...l,
                items: l.items.map((i) =>
                  i.id === item.id ? { ...i, isDone: item.isDone } : i
                ),
              }
            : l
        )
      );
      showError(
        err instanceof Error ? err.message : "Could not update task status."
      );
    }
  };

  const handleUpdateItem = async (
    itemId: string,
    updates: { title: string; notes: string | null; dueDate: string | null }
  ): Promise<boolean> => {
    try {
      const res = await fetch(`/api/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to save item changes.");
        return false;
      }
      const updated: ItemDTO = data.item;
      setLists((prev) =>
        prev.map((l) =>
          l.id === updated.listId
            ? {
                ...l,
                items: l.items.map((i) => (i.id === itemId ? updated : i)),
              }
            : l
        )
      );
      showSuccess("Task updated.");
      announce(`Updated task ${updated.title}`);
      return true;
    } catch {
      showError("Network error while updating item.");
      return false;
    }
  };

  const handleDeleteItem = async (item: ItemDTO) => {
    setLists((prev) =>
      prev.map((l) =>
        l.id === item.listId
          ? { ...l, items: l.items.filter((i) => i.id !== item.id) }
          : l
      )
    );

    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to delete item.");
      }
      announce(`Deleted task ${item.title}`);
    } catch (err) {
      setLists((prev) =>
        prev.map((l) =>
          l.id === item.listId && !l.items.some((i) => i.id === item.id)
            ? { ...l, items: [item, ...l.items] }
            : l
        )
      );
      showError(err instanceof Error ? err.message : "Could not delete item.");
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      showError("Failed to sign out. Please try again.");
      setIsLoggingOut(false);
    }
  };

  const handleHeaderRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList || !headerTitleDraft.trim()) return;
    const ok = await handleRenameList(
      activeList.id,
      headerTitleDraft.trim(),
      activeList.color
    );
    if (ok) setIsRenamingHeader(false);
  };

  const userInitials = getInitials(user.name, user.email);
  const firstName =
    user.name?.trim().split(/\s+/)[0] || user.email.split("@")[0];
  const reactiveAmbientColor =
    activeView === "list" && activeList ? activeList.color : undefined;

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <AmbientCanvas intensity="subtle" accentColor={reactiveAmbientColor} />

      {/* Screen reader live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Minimal Frosted Top Navigation */}
      <header className="atelier-glass-bar sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open lists menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-sidebar-drawer"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-900/10 bg-paper-elevated text-ink shadow-atelier-xs transition-colors hover:bg-paper-muted md:hidden dark:border-white/10 dark:bg-white/[0.05] dark:text-[#F5F1E8] dark:hover:bg-white/10"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={openOverview}
              className="group flex items-center text-left transition-opacity hover:opacity-90"
            >
              <TickedBrand size="sm" />
            </button>

            <div className="ml-2 hidden items-center gap-2 md:flex">
              <span
                aria-live="polite"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-900/[0.08] bg-paper-elevated/80 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-ink-soft dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C4BDB3]"
              >
                <ListTodo className="h-3 w-3 text-ember-500" aria-hidden="true" />
                {workspaceTotals.open} open
              </span>

              {workspaceTotals.overdue > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-ember-500/25 bg-ember-500/[0.1] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-ember-700 dark:text-ember-300">
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {workspaceTotals.overdue} overdue
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-full border border-stone-900/[0.08] bg-paper-elevated/85 py-1 pl-1.5 pr-3 shadow-atelier-xs sm:flex dark:border-white/[0.08] dark:bg-white/[0.04]">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-ember-500 text-[10px] font-bold text-white"
              >
                {userInitials}
              </span>
              <span className="max-w-[140px] truncate text-xs font-medium text-ink dark:text-[#E5DFD5]">
                {user.name ?? user.email}
              </span>
            </div>

            <PwaInstallButton />
            <ThemeToggle />

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={isLoggingOut}
              aria-label="Sign out"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated px-3 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-stone-900/20 hover:text-ink disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isLoggingOut ? "Leaving..." : "Sign out"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Studio Three-Zone Atelier Shell */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:gap-7 lg:px-8">
        {/* Desktop Floating Sidebar Rail */}
        <aside
          aria-label="Lists sidebar"
          className="atelier-surface sticky top-24 hidden h-[calc(100dvh-7.5rem)] w-72 shrink-0 overflow-hidden rounded-[26px] md:block lg:w-[285px]"
        >
          <ListSidebar
            lists={lists}
            activeView={activeView}
            activeListId={activeListId}
            createTrigger={createTrigger}
            onSelectOverview={openOverview}
            onSelectList={openList}
            onCreateList={handleCreateList}
            onRenameList={handleRenameList}
            onRequestDeleteList={(list) => setListToDelete(list)}
          />
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 flex md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Lists navigation"
          >
            <div
              className="fixed inset-0 bg-obsidian/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              id="mobile-sidebar-drawer"
              className="relative z-10 flex w-80 max-w-[86vw] flex-col border-r border-stone-900/10 bg-paper shadow-atelier-lg dark:border-white/10 dark:bg-obsidian-elevated"
            >
              <div className="flex items-center justify-between border-b border-stone-900/[0.08] px-4 py-3.5 dark:border-white/[0.07]">
                <TickedBrand size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close lists menu"
                  className="rounded-lg p-1.5 text-ink-soft hover:bg-stone-900/5 dark:text-[#9C958B] dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <ListSidebar
                  lists={lists}
                  activeView={activeView}
                  activeListId={activeListId}
                  createTrigger={createTrigger}
                  onSelectOverview={openOverview}
                  onSelectList={openList}
                  onCreateList={handleCreateList}
                  onRenameList={handleRenameList}
                  onRequestDeleteList={(list) => {
                    setMobileMenuOpen(false);
                    setListToDelete(list);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Center Main Canvas */}
        <main id="main-content" className="min-w-0 flex-1 pb-12">
          {activeView === "overview" || !activeList ? (
            <DashboardOverview
              firstName={firstName}
              greeting={greeting}
              dateStamp={dateStamp}
              lists={lists}
              onSelectList={openList}
              onToggleDone={handleToggleDone}
              onQuickCreateList={triggerQuickCreateList}
            />
          ) : (
            <div className="mx-auto max-w-3xl">
              {/* Breadcrumb Bar */}
              <div className="mb-4 flex items-center justify-between px-1 animate-rise-in">
                <button
                  type="button"
                  onClick={openOverview}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-ember-600 dark:text-[#8E877E] dark:hover:text-ember-300"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Overview
                </button>
                <p className="hidden font-mono text-[11px] text-ink-muted/80 sm:block dark:text-[#756F67]">
                  Press{" "}
                  <kbd className="rounded border border-stone-900/15 px-1 py-0.5 text-[10px] dark:border-white/15">
                    /
                  </kbd>{" "}
                  to capture
                </p>
              </div>

              {/* Active List Hero Card with Live Radial Ring */}
              <section
                aria-label="Active list overview"
                className="atelier-surface relative overflow-hidden rounded-[26px] p-5 sm:p-6 animate-rise-in"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full opacity-[0.16] blur-3xl dark:opacity-[0.24]"
                  style={{ backgroundColor: activeList.color }}
                />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <RadialProgress
                      percentage={activeStats.pct}
                      size={58}
                      strokeWidth={4.5}
                      color={activeList.color}
                      label={`${activeList.title} completion progress`}
                    />

                    <div className="min-w-0 flex-1">
                      {isRenamingHeader ? (
                        <form
                          onSubmit={handleHeaderRenameSubmit}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <label
                            htmlFor="header-rename-input"
                            className="sr-only"
                          >
                            Rename active list
                          </label>
                          <input
                            id="header-rename-input"
                            type="text"
                            value={headerTitleDraft}
                            onChange={(e) => setHeaderTitleDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") setIsRenamingHeader(false);
                            }}
                            maxLength={100}
                            autoFocus
                            className="w-full max-w-xs rounded-xl border border-ember-500/60 bg-paper-elevated px-3 py-1.5 text-lg font-semibold text-ink focus:outline-none focus:ring-4 focus:ring-ember-500/15 dark:bg-obsidian-elevated dark:text-[#FAF7F2]"
                          />
                          <button
                            type="submit"
                            className="btn-ink px-3 py-1.5 text-xs"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsRenamingHeader(false)}
                            className="rounded-xl border border-stone-900/10 px-3 py-1.5 text-xs font-medium text-ink-soft hover:bg-stone-900/5 dark:border-white/10 dark:text-[#A39C92] dark:hover:bg-white/10"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h1 className="truncate text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-[1.8rem] dark:text-[#FAF7F2]">
                            {activeList.title}
                          </h1>
                          {activeStats.all > 0 && activeStats.pct === 100 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sage-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-sage-500 dark:text-sage-400">
                              <CheckCircle2
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                              All clear
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] font-medium">
                        <span className="rounded-full bg-stone-900/[0.06] px-2.5 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#C4BDB3]">
                          <strong className="font-bold tabular-nums text-ink dark:text-white">
                            {activeStats.open}
                          </strong>{" "}
                          open
                        </span>
                        <span className="rounded-full bg-sage-500/[0.12] px-2.5 py-0.5 text-sage-500 dark:text-sage-400">
                          <strong className="font-bold tabular-nums">
                            {activeStats.done}
                          </strong>{" "}
                          done
                        </span>
                        {activeStats.overdue > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ember-500/[0.14] px-2.5 py-0.5 font-semibold text-ember-700 dark:text-ember-300">
                            <AlertCircle className="h-3 w-3" aria-hidden="true" />
                            <span className="tabular-nums">
                              {activeStats.overdue}
                            </span>{" "}
                            overdue
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isRenamingHeader && (
                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          setHeaderTitleDraft(activeList.title);
                          setIsRenamingHeader(true);
                        }}
                        aria-label={`Rename ${activeList.title}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => setListToDelete(activeList)}
                        aria-label={`Delete ${activeList.title}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] px-3 py-1.5 text-xs font-semibold text-rose-700 transition-all hover:bg-rose-500/15 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Tactile Quick-Capture Bar */}
              <form
                onSubmit={handleAddItem}
                aria-label={`Add item to ${activeList.title}`}
                className="atelier-surface mt-4 overflow-hidden rounded-[22px] p-3 transition-all duration-200 focus-within:border-ember-500/60 focus-within:ring-4 focus-within:ring-ember-500/10 dark:focus-within:border-ember-400/50 dark:focus-within:ring-ember-400/15 animate-rise-in"
                style={{ animationDelay: "55ms" }}
              >
                <div className="flex items-center gap-2.5 px-1">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-ember-500/[0.12] text-ember-600 dark:bg-ember-400/15 dark:text-ember-300"
                    aria-hidden="true"
                  >
                    <Plus className="h-4 w-4" />
                  </span>
                  <label htmlFor="add-item-input" className="sr-only">
                    New task title
                  </label>
                  <input
                    ref={addItemInputRef}
                    id="add-item-input"
                    type="text"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    placeholder={`Capture a task in ${activeList.title}...`}
                    maxLength={250}
                    className="block w-full bg-transparent py-2 text-sm font-medium text-ink placeholder-ink-muted focus:outline-none dark:text-[#FAF7F2] dark:placeholder-[#756F67]"
                  />
                </div>

                {showNotesField && (
                  <div className="mt-2 px-1">
                    <label htmlFor="add-item-notes" className="sr-only">
                      Task notes (optional)
                    </label>
                    <input
                      id="add-item-notes"
                      type="text"
                      value={newItemNotes}
                      onChange={(e) => setNewItemNotes(e.target.value)}
                      placeholder="Add optional context or notes..."
                      maxLength={1000}
                      className="block w-full rounded-xl border border-stone-900/10 bg-paper/70 px-3 py-2 text-xs text-ink placeholder-ink-muted focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#E5DFD5] dark:placeholder-[#756F67]"
                    />
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-900/[0.06] pt-2.5 dark:border-white/[0.06]">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex items-center">
                      <label htmlFor="add-item-due-date" className="sr-only">
                        Due date (optional)
                      </label>
                      <Calendar
                        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
                        aria-hidden="true"
                      />
                      <input
                        id="add-item-due-date"
                        type="date"
                        value={newItemDueDate}
                        onChange={(e) => setNewItemDueDate(e.target.value)}
                        title="Optional due date"
                        className="rounded-xl border border-stone-900/10 bg-paper/70 py-1.5 pl-8 pr-2.5 text-xs font-medium text-ink-soft transition-colors hover:border-stone-900/20 focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowNotesField((prev) => !prev)}
                      aria-expanded={showNotesField}
                      aria-label="Toggle optional notes field"
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        showNotesField || newItemNotes
                          ? "border-ember-500/35 bg-ember-500/10 text-ember-700 dark:border-ember-400/35 dark:bg-ember-400/15 dark:text-ember-300"
                          : "border-stone-900/10 bg-paper/70 text-ink-soft hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/10"
                      }`}
                    >
                      <StickyNote className="h-3.5 w-3.5" aria-hidden="true" />
                      {newItemNotes ? "Notes added" : "Notes"}
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isAddingItem || !newItemTitle.trim()}
                    className="btn-ink gap-1.5 px-4 py-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAddingItem ? "Adding..." : "Add task"}
                  </button>
                </div>
              </form>

              {/* Segmented Filter Tabs + Instant Search */}
              <div
                className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between animate-rise-in"
                style={{ animationDelay: "95ms" }}
              >
                <div
                  role="tablist"
                  aria-label="Filter items by status"
                  className="inline-flex self-start rounded-2xl border border-stone-900/[0.08] bg-stone-900/[0.05] p-1 dark:border-white/[0.07] dark:bg-white/[0.04]"
                >
                  {(
                    [
                      { key: "all", label: "All", count: activeStats.all },
                      { key: "open", label: "Open", count: activeStats.open },
                      { key: "done", label: "Done", count: activeStats.done },
                    ] as const
                  ).map((tab) => {
                    const selected = statusFilter === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setStatusFilter(tab.key)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                          selected
                            ? "bg-paper-elevated text-ink shadow-atelier-xs dark:bg-[#262320] dark:text-[#FAF7F2]"
                            : "text-ink-soft hover:text-ink dark:text-[#9C958B] dark:hover:text-white"
                        }`}
                      >
                        {tab.label}
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                            selected
                              ? "bg-ember-500/15 text-ember-700 dark:bg-ember-400/20 dark:text-ember-300"
                              : "bg-stone-900/[0.06] text-ink-muted dark:bg-white/[0.06] dark:text-[#8E877E]"
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-56">
                  <label htmlFor="search-items-input" className="sr-only">
                    Search tasks in {activeList.title}
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="search-items-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter tasks..."
                    className="block w-full rounded-xl border border-stone-900/[0.09] bg-paper-elevated/85 py-1.5 pl-8 pr-3 text-xs text-ink placeholder-ink-muted shadow-atelier-xs transition-all focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none focus:ring-4 focus:ring-ember-500/10 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#E5DFD5] dark:placeholder-[#756F67]"
                  />
                </div>
              </div>

              {/* Staggered Task Cards */}
              <section
                aria-label={`${activeList.title} items`}
                className="mt-4"
              >
                {filteredItems.length === 0 ? (
                  <div className="rounded-[24px] border border-dashed border-stone-900/15 bg-paper-elevated/45 px-6 py-14 text-center dark:border-white/10 dark:bg-white/[0.02]">
                    <p className="font-serif text-lg italic text-ink dark:text-[#E5DFD5]">
                      {searchQuery.trim()
                        ? `Nothing matching "${searchQuery.trim()}".`
                        : activeStats.all === 0
                          ? "A fresh, uncluttered page."
                          : statusFilter === "open"
                            ? "Everything here is complete."
                            : "No finished tasks yet."}
                    </p>
                    <p className="mt-1.5 text-xs text-ink-muted dark:text-[#8E877E]">
                      {searchQuery.trim()
                        ? "Clear the search query to view all items."
                        : activeStats.all === 0
                          ? 'Press "/" above to add your first task.'
                          : "Switch filter tabs above to view other tasks."}
                    </p>
                  </div>
                ) : (
                  <ul role="list" className="space-y-2.5">
                    {filteredItems.map((item, idx) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        index={idx}
                        accentColor={activeList.color}
                        onToggleDone={handleToggleDone}
                        onUpdateItem={handleUpdateItem}
                        onDeleteItem={handleDeleteItem}
                      />
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </main>

        {/* Right-Hand Focus & Deadlines Companion Rail (Desktop XL) */}
        <FocusRail
          lists={lists}
          activeListId={activeView === "list" ? activeListId : null}
          onSelectList={openList}
        />
      </div>

      {/* Delete List Confirmation Modal */}
      <ConfirmModal
        open={Boolean(listToDelete)}
        title={listToDelete ? `Delete "${listToDelete.title}"?` : "Delete list?"}
        description={
          listToDelete
            ? `This will permanently delete "${listToDelete.title}" and all ${listToDelete.items.length} ${
                listToDelete.items.length === 1 ? "item" : "items"
              } inside it. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete collection"
        isLoading={isDeletingList}
        onConfirm={() => void confirmDeleteList()}
        onCancel={() => {
          if (!isDeletingList) setListToDelete(null);
        }}
      />
    </div>
  );
}
