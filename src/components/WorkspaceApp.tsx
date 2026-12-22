"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Bell,
  Calendar,
  CheckCircle2,
  Command,
  Flag,
  ListTodo,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Timer,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  getDueStatus,
  getTodayDateString,
  getTomorrowDateString,
} from "@/lib/dates";
import {
  clearDemoLists,
  createNextDemoRecurringItem,
  loadDemoLists,
  makeLocalId,
  normalizeDemoDueDate,
  saveDemoLists,
} from "@/lib/demo-data";
import { parseNaturalTask } from "@/lib/naturalTaskParser";
import {
  PRIORITY_WEIGHT,
  type ItemDTO,
  type ListShareDTO,
  type ListWithItemsDTO,
  type Priority,
  type Recurrence,
  type SortMode,
  type StatusFilter,
  type SubtaskDTO,
  type UserSummary,
  type WorkspaceView,
} from "@/lib/types";
import { useFocusSession, type FocusTarget } from "@/lib/useFocusSession";
import { AccountSettingsModal } from "./AccountSettingsModal";
import { AmbientCanvas } from "./AmbientCanvas";
import {
  DatePickerPopover,
  PriorityPickerPopover,
  RecurrencePickerPopover,
} from "./CapturePickers";
import { CommandPalette, type QuickCapturePayload } from "./CommandPalette";
import { ConfirmModal } from "./ConfirmModal";
import { DashboardOverview } from "./DashboardOverview";
import { EveningShutdownModal } from "./EveningShutdownModal";
import { FocusRail } from "./FocusRail";
import { FocusSheetModal } from "./FocusSheetModal";
import { ItemRow } from "./ItemRow";
import { ListSidebar } from "./ListSidebar";
import { OnboardingWalkthroughModal } from "./OnboardingWalkthroughModal";
import { PwaInstallButton } from "./PwaManager";
import { RadialProgress } from "./RadialProgress";
import { ShareListModal } from "./ShareListModal";
import { SmartViewCanvas } from "./SmartViewCanvas";
import { TaskDetailDrawer } from "./TaskDetailDrawer";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";
import { useToast } from "./ToastProvider";

interface WorkspaceAppProps {
  user: UserSummary;
  initialLists: ListWithItemsDTO[];
  demoMode?: boolean;
}

const REMINDERS_ENABLED_KEY = "ticked-reminders-enabled";
const REMINDERS_LAST_SENT_KEY = "ticked-reminders-last-sent";
const PENDING_VERIFY_URL_KEY = "ticked-pending-verify-url";
const WALKTHROUGH_SEEN_PREFIX = "ticked-walkthrough-seen:";

function toLocalHref(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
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

export function WorkspaceApp({
  user: initialUser,
  initialLists,
  demoMode = false,
}: WorkspaceAppProps) {
  const router = useRouter();
  const { showError, showSuccess } = useToast();

  const [currentUser, setCurrentUser] = useState<UserSummary>(initialUser);
  const [lists, setLists] = useState<ListWithItemsDTO[]>(initialLists);
  const demoHydratedRef = useRef(false);
  const [activeView, setActiveView] = useState<WorkspaceView>("overview");
  const [activeListId, setActiveListId] = useState<string | null>(
    initialLists[0]?.id ?? null
  );
  const [createTrigger, setCreateTrigger] = useState(0);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("manual");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Add item form state
  const [newItemTitle, setNewItemTitle] = useState("");
  const [newItemDueDate, setNewItemDueDate] = useState("");
  const [newItemPriority, setNewItemPriority] = useState<Priority>("medium");
  const [newItemRecurrence, setNewItemRecurrence] =
    useState<Recurrence>("none");
  const [newItemNotes, setNewItemNotes] = useState("");
  const [showNotesField, setShowNotesField] = useState(false);
  const [keepLiteralTitle, setKeepLiteralTitle] = useState(false);
  const [isAddingItem, setIsAddingItem] = useState(false);

  const parsedNewTask = useMemo(
    () => parseNaturalTask(newItemTitle),
    [newItemTitle]
  );

  // Drag-and-drop state
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);

  // Header inline rename state
  const [isRenamingHeader, setIsRenamingHeader] = useState(false);
  const [headerTitleDraft, setHeaderTitleDraft] = useState("");

  // Modals & Overlays
  const [listToDelete, setListToDelete] = useState<ListWithItemsDTO | null>(
    null
  );
  const [isDeletingList, setIsDeletingList] = useState(false);
  const [shareModalListId, setShareModalListId] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shutdownOpen, setShutdownOpen] = useState(false);
  const [focusSheetOpen, setFocusSheetOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [inspectedItemId, setInspectedItemId] = useState<string | null>(null);

  // Shared Focus Timer + Soundscapes session (powers desktop rail & mobile/laptop sheet)
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
  const focusSession = useFocusSession(focusTarget);

  const openTaskOptions = useMemo(() => {
    const opts: FocusTarget[] = [];
    for (const list of lists) {
      for (const item of list.items) {
        if (!item.isDone) {
          opts.push({ item, listTitle: list.title });
        }
      }
    }
    return opts;
  }, [lists]);

  const inspectedContext = useMemo(() => {
    if (!inspectedItemId) return null;
    for (const list of lists) {
      const found = list.items.find((i) => i.id === inspectedItemId);
      if (found) {
        return {
          item: found,
          listTitle: list.title,
          listColor: list.color,
          canEdit: list.accessRole !== "viewer",
        };
      }
    }
    return null;
  }, [lists, inspectedItemId]);

  const handleStartFocus = useCallback((item: ItemDTO, listTitle: string) => {
    setFocusTarget({ item, listTitle });
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      setFocusSheetOpen(true);
    }
  }, []);

  // PWA Due-Date Reminders
  const [remindersEnabled, setRemindersEnabled] = useState(false);

  // Soft Email Verification Banner
  const [verifyBannerDismissed, setVerifyBannerDismissed] = useState(false);
  const [isResendingVerification, setIsResendingVerification] = useState(false);
  const [verificationFallbackUrl, setVerificationFallbackUrl] = useState<
    string | null
  >(null);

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
      const savedReminders =
        window.localStorage.getItem(REMINDERS_ENABLED_KEY) === "true" &&
        typeof Notification !== "undefined" &&
        Notification.permission === "granted";
      setRemindersEnabled(savedReminders);
      if (initialUser.emailVerified) {
        window.sessionStorage.removeItem(PENDING_VERIFY_URL_KEY);
      } else {
        const pendingUrl = window.sessionStorage.getItem(PENDING_VERIFY_URL_KEY);
        if (pendingUrl) {
          setVerificationFallbackUrl(pendingUrl);
        }
      }

      // Hydrate browser-local demo state cleanly after mount
      if (demoMode) {
        const storedDemo = loadDemoLists();
        setLists(storedDemo);
        setActiveListId(storedDemo[0]?.id ?? null);
        demoHydratedRef.current = true;
        return;
      }

      // Optional first-time signup walkthrough (?welcome=1 or brand-new empty account)
      const walkthroughKey = `${WALKTHROUGH_SEEN_PREFIX}${initialUser.id}`;
      const params = new URLSearchParams(window.location.search);
      const isFreshWelcome = params.get("welcome") === "1";
      if (isFreshWelcome) {
        params.delete("welcome");
        const cleanSearch = params.toString();
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ""}`
        );
      }
      const alreadySeen = window.localStorage.getItem(walkthroughKey) === "1";
      if (!alreadySeen && (isFreshWelcome || initialLists.length === 0)) {
        setWalkthroughOpen(true);
      }
    } catch {
      setDateStamp("");
    }
  }, [demoMode, initialUser.emailVerified, initialUser.id, initialLists.length]);

  useEffect(() => {
    if (!demoMode || !demoHydratedRef.current) return;
    saveDemoLists(lists);
  }, [demoMode, lists]);

  const handleResetDemo = useCallback(() => {
    const fresh = clearDemoLists();
    setLists(fresh);
    setActiveListId(fresh[0]?.id ?? null);
    setActiveView("overview");
    setFocusTarget(null);
    setInspectedItemId(null);
    showSuccess("Demo workspace reset to sample tasks.");
  }, [showSuccess]);

  const dismissWalkthrough = useCallback(() => {
    setWalkthroughOpen(false);
    try {
      window.localStorage.setItem(
        `${WALKTHROUGH_SEEN_PREFIX}${currentUser.id}`,
        "1"
      );
    } catch {
      // Ignore storage access errors
    }
  }, [currentUser.id]);

  const announce = useCallback((text: string) => {
    setAnnouncement("");
    window.requestAnimationFrame(() => setAnnouncement(text));
  }, []);

  const activeList = useMemo(
    () => lists.find((l) => l.id === activeListId) ?? null,
    [lists, activeListId]
  );

  const shareModalList = useMemo(
    () => lists.find((l) => l.id === shareModalListId) ?? null,
    [lists, shareModalListId]
  );

  const openList = useCallback((id: string) => {
    setActiveListId(id);
    setActiveView("list");
    setIsRenamingHeader(false);
    setSearchQuery("");
    setMobileMenuOpen(false);
  }, []);

  const openSmartView = useCallback((view: Exclude<WorkspaceView, "list">) => {
    setActiveView(view);
    setIsRenamingHeader(false);
    setMobileMenuOpen(false);
  }, []);

  const triggerQuickCreateList = useCallback(() => {
    setCreateTrigger((n) => n + 1);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileMenuOpen(true);
    }
  }, []);

  // Global keyboard shortcuts: Ctrl/Cmd+K for Command Palette, "/" for quick capture, Esc for drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
        return;
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !commandPaletteOpen &&
        !settingsOpen &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        if (activeView === "list") {
          e.preventDefault();
          addItemInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, activeView, commandPaletteOpen, settingsOpen]);

  const workspaceTotals = useMemo(() => {
    let open = 0;
    let overdue = 0;
    let dueToday = 0;
    for (const list of lists) {
      for (const item of list.items) {
        if (!item.isDone) {
          open += 1;
          const status = getDueStatus(item.dueDate, false);
          if (status === "overdue") overdue += 1;
          else if (status === "today") dueToday += 1;
        }
      }
    }
    return { open, overdue, dueToday };
  }, [lists]);

  // --- PWA Due-Date Reminder Delivery ---
  const showDueNotification = useCallback(
    async (force = false) => {
      if (typeof Notification === "undefined") {
        if (force) showError("This browser does not support notifications.");
        return;
      }
      if (Notification.permission !== "granted") {
        if (force) showError("Notification permission is not granted.");
        return;
      }

      const todayKey = getTodayDateString();
      if (!force) {
        const lastSent = window.localStorage.getItem(REMINDERS_LAST_SENT_KEY);
        if (lastSent === todayKey) return;
      }

      const urgentCount = workspaceTotals.overdue + workspaceTotals.dueToday;
      if (urgentCount === 0 && !force) return;

      const title =
        urgentCount > 0
          ? `Ticked · ${urgentCount} ${urgentCount === 1 ? "task" : "tasks"} need attention`
          : "Ticked · All clear today";
      const body =
        urgentCount > 0
          ? `${workspaceTotals.overdue} overdue · ${workspaceTotals.dueToday} due today across your collections.`
          : "You have no overdue or due-today tasks right now.";

      try {
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg && "showNotification" in reg) {
            await reg.showNotification(title, {
              body,
              icon: "/icons/icon-192.png",
              badge: "/icons/icon-192.png",
              tag: "ticked-daily-reminder",
            });
            window.localStorage.setItem(REMINDERS_LAST_SENT_KEY, todayKey);
            if (force) showSuccess("Reminder notification sent.");
            return;
          }
        }
        new Notification(title, { body, icon: "/icons/icon-192.png" });
        window.localStorage.setItem(REMINDERS_LAST_SENT_KEY, todayKey);
        if (force) showSuccess("Reminder notification sent.");
      } catch {
        if (force) showError("Could not display browser notification.");
      }
    },
    [workspaceTotals.overdue, workspaceTotals.dueToday, showError, showSuccess]
  );

  // Trigger daily due-date notification once per day when enabled
  useEffect(() => {
    if (!remindersEnabled) return;
    const timer = window.setTimeout(() => {
      void showDueNotification(false);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [remindersEnabled, showDueNotification]);

  const handleToggleReminders = async (enable: boolean) => {
    if (!enable) {
      setRemindersEnabled(false);
      window.localStorage.setItem(REMINDERS_ENABLED_KEY, "false");
      showSuccess("Due-date reminders disabled.");
      return;
    }

    if (typeof Notification === "undefined") {
      showError("Your browser does not support desktop/PWA notifications.");
      return;
    }

    const permission =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();

    if (permission !== "granted") {
      showError("Notification permission was denied in your browser.");
      setRemindersEnabled(false);
      window.localStorage.setItem(REMINDERS_ENABLED_KEY, "false");
      return;
    }

    setRemindersEnabled(true);
    window.localStorage.setItem(REMINDERS_ENABLED_KEY, "true");
    showSuccess("Due-date reminders enabled.");
    await showDueNotification(true);
  };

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

  const filteredAndSortedItems = useMemo(() => {
    if (!activeList) return [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = activeList.items.filter((item) => {
      if (statusFilter === "open" && item.isDone) return false;
      if (statusFilter === "done" && !item.isDone) return false;
      if (q) {
        const subText = item.subtasks.map((s) => s.title).join(" ");
        const hay = `${item.title} ${item.notes ?? ""} ${subText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      // Keep open tasks above done tasks in "all" mode
      if (a.isDone !== b.isDone) return a.isDone ? 1 : -1;

      if (sortMode === "priority") {
        const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
        if (pDiff !== 0) return pDiff;
        return a.position - b.position;
      }
      if (sortMode === "dueDate") {
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        if (a.dueDate && b.dueDate) {
          const cmp = a.dueDate.localeCompare(b.dueDate);
          if (cmp !== 0) return cmp;
        }
        return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      }
      if (sortMode === "newest") {
        return b.createdAt.localeCompare(a.createdAt);
      }
      // Manual drag-and-drop order
      if (a.position !== b.position) return a.position - b.position;
      return b.createdAt.localeCompare(a.createdAt);
    });

    return sorted;
  }, [activeList, statusFilter, searchQuery, sortMode]);

  const canEditActiveList = Boolean(
    activeList && activeList.accessRole !== "viewer"
  );
  const canReorderActiveList =
    canEditActiveList &&
    sortMode === "manual" &&
    searchQuery.trim().length === 0 &&
    statusFilter !== "done";

  // --- List CRUD ---
  const handleCreateList = async (
    title: string,
    color: string
  ): Promise<boolean> => {
    if (demoMode) {
      const nowIso = new Date().toISOString();
      const created: ListWithItemsDTO = {
        id: makeLocalId("demo-list"),
        title: title.trim(),
        color,
        isOwner: true,
        accessRole: "owner",
        ownerName: currentUser.name,
        ownerEmail: currentUser.email,
        shares: [],
        createdAt: nowIso,
        updatedAt: nowIso,
        items: [],
      };
      setLists((prev) => [...prev, created]);
      setActiveListId(created.id);
      setActiveView("list");
      setStatusFilter("all");
      setSearchQuery("");
      setMobileMenuOpen(false);
      showSuccess(`Created "${created.title}".`);
      announce(`Created list ${created.title}`);
      return true;
    }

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
    if (demoMode) {
      const trimmed = title.trim();
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId
            ? { ...l, title: trimmed, color, updatedAt: new Date().toISOString() }
            : l
        )
      );
      showSuccess(`Renamed to "${trimmed}".`);
      announce(`Renamed list to ${trimmed}`);
      return true;
    }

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

    if (demoMode) {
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
      return;
    }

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

  // --- Share Updates ---
  const handleSharesUpdated = (listId: string, shares: ListShareDTO[]) => {
    setLists((prev) =>
      prev.map((l) => (l.id === listId ? { ...l, shares } : l))
    );
  };

  const handleLeftSharedList = (listId: string) => {
    const remaining = lists.filter((l) => l.id !== listId);
    setLists(remaining);
    if (activeListId === listId) {
      setActiveListId(remaining[0]?.id ?? null);
      setActiveView("overview");
    }
  };

  // --- Item CRUD + Quick Capture + Undo + Recurrence ---
  const createItemInList = async (
    listId: string,
    payload: {
      title: string;
      notes?: string | null;
      dueDate?: string | null;
      priority?: Priority;
      recurrence?: Recurrence;
      isDone?: boolean;
      subtasks?: Array<{ title: string; isDone: boolean }>;
    }
  ): Promise<ItemDTO | null> => {
    if (demoMode) {
      const nowIso = new Date().toISOString();
      const itemId = makeLocalId("demo-item");
      const isDone = Boolean(payload.isDone);
      const created: ItemDTO = {
        id: itemId,
        title: payload.title.trim(),
        notes: payload.notes ?? null,
        isDone,
        priority: payload.priority ?? "medium",
        position: 0,
        recurrence: payload.recurrence ?? "none",
        dueDate: normalizeDemoDueDate(payload.dueDate),
        completedAt: isDone ? nowIso : null,
        listId,
        subtasks: (payload.subtasks ?? []).map((s, idx) => ({
          id: makeLocalId("demo-sub"),
          title: s.title,
          isDone: s.isDone,
          position: idx,
          itemId,
          createdAt: nowIso,
          updatedAt: nowIso,
        })),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId ? { ...l, items: [created, ...l.items] } : l
        )
      );
      return created;
    }

    try {
      const res = await fetch(`/api/lists/${listId}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to add item.");
        return null;
      }
      const created: ItemDTO = data.item;
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId ? { ...l, items: [created, ...l.items] } : l
        )
      );
      return created;
    } catch {
      showError("Network error while adding item.");
      return null;
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeList || !canEditActiveList) return;
    const trimmed = newItemTitle.trim();
    if (!trimmed) return;

    const useParsed = !keepLiteralTitle && parsedNewTask.hasTokens;
    const finalTitle = useParsed ? parsedNewTask.cleanTitle : trimmed;
    const finalDueDate =
      newItemDueDate || (useParsed ? parsedNewTask.dueDate : null) || null;
    const finalPriority =
      newItemPriority !== "medium"
        ? newItemPriority
        : useParsed && parsedNewTask.priority
          ? parsedNewTask.priority
          : "medium";
    const finalRecurrence =
      newItemRecurrence !== "none"
        ? newItemRecurrence
        : useParsed && parsedNewTask.recurrence
          ? parsedNewTask.recurrence
          : "none";

    setIsAddingItem(true);
    const created = await createItemInList(activeList.id, {
      title: finalTitle,
      notes: newItemNotes.trim() || null,
      dueDate: finalDueDate,
      priority: finalPriority,
      recurrence: finalRecurrence,
    });
    setIsAddingItem(false);

    if (created) {
      setNewItemTitle("");
      setNewItemDueDate("");
      setNewItemPriority("medium");
      setNewItemRecurrence("none");
      setNewItemNotes("");
      setShowNotesField(false);
      setKeepLiteralTitle(false);
      announce(`Added task ${created.title}`);
      addItemInputRef.current?.focus();
    }
  };

  const handlePaletteQuickCapture = async (
    listId: string,
    payload: QuickCapturePayload
  ) => {
    const created = await createItemInList(listId, payload);
    if (created) {
      const targetList = lists.find((l) => l.id === listId);
      showSuccess(
        `Added "${created.title}"${targetList ? ` to ${targetList.title}` : ""}.`
      );
    }
  };

  const handleRolloverToTomorrow = useCallback(
    async (itemsToRoll: ItemDTO[]): Promise<number> => {
      if (itemsToRoll.length === 0) return 0;
      const tomorrow = getTomorrowDateString();

      if (demoMode) {
        const tomorrowIso = normalizeDemoDueDate(tomorrow);
        const ids = new Set(itemsToRoll.map((i) => i.id));
        const nowIso = new Date().toISOString();
        setLists((prev) =>
          prev.map((l) => ({
            ...l,
            items: l.items.map((i) =>
              ids.has(i.id)
                ? { ...i, dueDate: tomorrowIso, updatedAt: nowIso }
                : i
            ),
          }))
        );
        showSuccess(
          `Rolled ${ids.size} ${ids.size === 1 ? "task" : "tasks"} to tomorrow.`
        );
        return ids.size;
      }

      const results = await Promise.all(
        itemsToRoll.map(async (item) => {
          try {
            const res = await fetch(`/api/items/${item.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ dueDate: tomorrow }),
            });
            if (!res.ok) return null;
            const data = await res.json().catch(() => null);
            return (data?.item as ItemDTO) ?? null;
          } catch {
            return null;
          }
        })
      );

      const updatedById = new Map<string, ItemDTO>();
      for (const updated of results) {
        if (updated) updatedById.set(updated.id, updated);
      }

      if (updatedById.size > 0) {
        setLists((prev) =>
          prev.map((l) => ({
            ...l,
            items: l.items.map((i) => updatedById.get(i.id) ?? i),
          }))
        );
        showSuccess(
          `Rolled ${updatedById.size} ${updatedById.size === 1 ? "task" : "tasks"} to tomorrow.`
        );
      } else {
        showError("Could not reschedule tasks right now.");
      }

      return updatedById.size;
    },
    [demoMode, showError, showSuccess]
  );

  const handleToggleDone = async (item: ItemDTO) => {
    const nextDone = !item.isDone;
    const optimisticCompletedAt = nextDone ? new Date().toISOString() : null;

    if (demoMode) {
      const nextRecurring = nextDone
        ? createNextDemoRecurringItem(item)
        : null;
      setLists((prev) =>
        prev.map((l) =>
          l.id === item.listId
            ? {
                ...l,
                items: [
                  ...(nextRecurring ? [nextRecurring] : []),
                  ...l.items.map((i) =>
                    i.id === item.id
                      ? {
                          ...i,
                          isDone: nextDone,
                          completedAt: optimisticCompletedAt,
                          updatedAt: new Date().toISOString(),
                        }
                      : i
                  ),
                ],
              }
            : l
        )
      );
      if (nextRecurring) {
        showSuccess(
          `Completed! Scheduled next ${nextRecurring.recurrence} occurrence.`
        );
      }
      announce(
        nextDone
          ? `Marked "${item.title}" as done`
          : `Marked "${item.title}" as open`
      );
      return;
    }

    setLists((prev) =>
      prev.map((l) =>
        l.id === item.listId
          ? {
              ...l,
              items: l.items.map((i) =>
                i.id === item.id
                  ? { ...i, isDone: nextDone, completedAt: optimisticCompletedAt }
                  : i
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
      const nextItem: ItemDTO | null = data.nextItem ?? null;

      setLists((prev) =>
        prev.map((l) =>
          l.id === item.listId
            ? {
                ...l,
                items: [
                  ...(nextItem ? [nextItem] : []),
                  ...l.items.map((i) => (i.id === item.id ? updated : i)),
                ],
              }
            : l
        )
      );

      if (nextItem) {
        showSuccess(
          `Completed! Scheduled next ${nextItem.recurrence} occurrence.`
        );
      }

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
                  i.id === item.id
                    ? { ...i, isDone: item.isDone, completedAt: item.completedAt }
                    : i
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
    updates: {
      title: string;
      notes: string | null;
      dueDate: string | null;
      priority: Priority;
      recurrence: Recurrence;
    }
  ): Promise<boolean> => {
    if (demoMode) {
      const nowIso = new Date().toISOString();
      const normalizedDue = normalizeDemoDueDate(updates.dueDate);
      setLists((prev) =>
        prev.map((l) => ({
          ...l,
          items: l.items.map((i) =>
            i.id === itemId
              ? {
                  ...i,
                  title: updates.title.trim(),
                  notes: updates.notes,
                  dueDate: normalizedDue,
                  priority: updates.priority,
                  recurrence: updates.recurrence,
                  updatedAt: nowIso,
                }
              : i
          ),
        }))
      );
      showSuccess("Task updated.");
      announce(`Updated task ${updates.title}`);
      return true;
    }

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

    if (focusTarget?.item.id === item.id) {
      setFocusTarget(null);
    }

    if (demoMode) {
      announce(`Deleted task ${item.title}`);
      showSuccess(`Deleted "${item.title}"`, {
        durationMs: 5500,
        action: {
          label: "Undo",
          onClick: async () => {
            const restored = await createItemInList(item.listId, {
              title: item.title,
              notes: item.notes,
              dueDate: item.dueDate,
              priority: item.priority,
              recurrence: item.recurrence,
              isDone: item.isDone,
              subtasks: item.subtasks.map((s) => ({
                title: s.title,
                isDone: s.isDone,
              })),
            });
            if (restored) {
              showSuccess(`Restored "${restored.title}".`);
            }
          },
        },
      });
      return;
    }

    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to delete item.");
      }

      announce(`Deleted task ${item.title}`);

      // 5-second Undo Toast restoring the task + its subtasks cleanly
      showSuccess(`Deleted "${item.title}"`, {
        durationMs: 5500,
        action: {
          label: "Undo",
          onClick: async () => {
            const restored = await createItemInList(item.listId, {
              title: item.title,
              notes: item.notes,
              dueDate: item.dueDate,
              priority: item.priority,
              recurrence: item.recurrence,
              isDone: item.isDone,
              subtasks: item.subtasks.map((s) => ({
                title: s.title,
                isDone: s.isDone,
              })),
            });
            if (restored) {
              showSuccess(`Restored "${restored.title}".`);
            }
          },
        },
      });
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

  // --- Drag-and-Drop Reorder ---
  const handleDropReorder = async (targetItemId: string) => {
    if (
      !activeList ||
      !draggingItemId ||
      draggingItemId === targetItemId ||
      !canReorderActiveList
    ) {
      setDraggingItemId(null);
      setDragOverItemId(null);
      return;
    }

    const currentOrdered = [...filteredAndSortedItems];
    const fromIdx = currentOrdered.findIndex((i) => i.id === draggingItemId);
    const toIdx = currentOrdered.findIndex((i) => i.id === targetItemId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggingItemId(null);
      setDragOverItemId(null);
      return;
    }

    const [moved] = currentOrdered.splice(fromIdx, 1);
    currentOrdered.splice(toIdx, 0, moved);

    // Compute new sequential positions across the whole list
    const remainingIds = activeList.items
      .filter((i) => !currentOrdered.some((c) => c.id === i.id))
      .map((i) => i.id);
    const finalOrderIds = [...currentOrdered.map((i) => i.id), ...remainingIds];
    const posMap = new Map(finalOrderIds.map((id, idx) => [id, idx]));

    setLists((prev) =>
      prev.map((l) =>
        l.id === activeList.id
          ? {
              ...l,
              items: l.items.map((i) => ({
                ...i,
                position: posMap.get(i.id) ?? i.position,
              })),
            }
          : l
      )
    );

    setDraggingItemId(null);
    setDragOverItemId(null);

    if (demoMode) return;

    try {
      const res = await fetch(`/api/lists/${activeList.id}/reorder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemIds: finalOrderIds }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showError(data.error ?? "Could not save task order.");
      }
    } catch {
      showError("Network error while saving task order.");
    }
  };

  // --- Subtasks CRUD ---
  const handleAddSubtask = async (
    itemId: string,
    title: string
  ): Promise<boolean> => {
    if (demoMode) {
      const nowIso = new Date().toISOString();
      setLists((prev) =>
        prev.map((l) => ({
          ...l,
          items: l.items.map((i) =>
            i.id === itemId
              ? {
                  ...i,
                  subtasks: [
                    ...i.subtasks,
                    {
                      id: makeLocalId("demo-sub"),
                      title: title.trim(),
                      isDone: false,
                      position: i.subtasks.length,
                      itemId,
                      createdAt: nowIso,
                      updatedAt: nowIso,
                    },
                  ],
                }
              : i
          ),
        }))
      );
      return true;
    }

    try {
      const res = await fetch(`/api/items/${itemId}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(data.error ?? "Failed to add subtask.");
        return false;
      }
      const created: SubtaskDTO = data.subtask;
      setLists((prev) =>
        prev.map((l) => ({
          ...l,
          items: l.items.map((i) =>
            i.id === itemId ? { ...i, subtasks: [...i.subtasks, created] } : i
          ),
        }))
      );
      return true;
    } catch {
      showError("Network error while adding subtask.");
      return false;
    }
  };

  const handleToggleSubtask = async (itemId: string, subtask: SubtaskDTO) => {
    const nextDone = !subtask.isDone;
    setLists((prev) =>
      prev.map((l) => ({
        ...l,
        items: l.items.map((i) =>
          i.id === itemId
            ? {
                ...i,
                subtasks: i.subtasks.map((s) =>
                  s.id === subtask.id ? { ...s, isDone: nextDone } : s
                ),
              }
            : i
        ),
      }))
    );

    if (demoMode) return;

    try {
      const res = await fetch(`/api/subtasks/${subtask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDone: nextDone }),
      });
      if (!res.ok) {
        throw new Error("Failed to update subtask.");
      }
    } catch {
      setLists((prev) =>
        prev.map((l) => ({
          ...l,
          items: l.items.map((i) =>
            i.id === itemId
              ? {
                  ...i,
                  subtasks: i.subtasks.map((s) =>
                    s.id === subtask.id ? { ...s, isDone: subtask.isDone } : s
                  ),
                }
              : i
          ),
        }))
      );
      showError("Could not update subtask.");
    }
  };

  const handleDeleteSubtask = async (itemId: string, subtaskId: string) => {
    let removed: SubtaskDTO | undefined;
    setLists((prev) =>
      prev.map((l) => ({
        ...l,
        items: l.items.map((i) => {
          if (i.id !== itemId) return i;
          removed = i.subtasks.find((s) => s.id === subtaskId);
          return {
            ...i,
            subtasks: i.subtasks.filter((s) => s.id !== subtaskId),
          };
        }),
      }))
    );

    if (demoMode) return;

    try {
      const res = await fetch(`/api/subtasks/${subtaskId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete subtask.");
    } catch {
      if (removed) {
        const sub = removed;
        setLists((prev) =>
          prev.map((l) => ({
            ...l,
            items: l.items.map((i) =>
              i.id === itemId ? { ...i, subtasks: [...i.subtasks, sub] } : i
            ),
          }))
        );
      }
      showError("Could not delete subtask.");
    }
  };

  const handleResendVerification = useCallback(async () => {
    setIsResendingVerification(true);
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        showError(
          typeof data.error === "string"
            ? data.error
            : "Could not send verification email right now."
        );
        return;
      }

      if (data.alreadyVerified) {
        setCurrentUser((prev) => ({ ...prev, emailVerified: true }));
        setVerificationFallbackUrl(null);
        try {
          window.sessionStorage.removeItem(PENDING_VERIFY_URL_KEY);
        } catch {
          // Ignore storage access errors
        }
        showSuccess("Your email is already verified.");
        return;
      }

      if (typeof data.fallbackUrl === "string") {
        setVerificationFallbackUrl(data.fallbackUrl);
        try {
          window.sessionStorage.setItem(
            PENDING_VERIFY_URL_KEY,
            data.fallbackUrl
          );
        } catch {
          // Ignore storage access errors
        }
      }

      showSuccess(
        typeof data.message === "string"
          ? data.message
          : "Verification link sent."
      );
    } catch {
      showError("Network error while sending verification link.");
    } finally {
      setIsResendingVerification(false);
    }
  }, [showError, showSuccess]);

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

  const userInitials = getInitials(currentUser.name, currentUser.email);
  const firstName =
    currentUser.name?.trim().split(/\s+/)[0] || currentUser.email.split("@")[0];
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
              onClick={() => openSmartView("overview")}
              className="group flex items-center text-left transition-opacity hover:opacity-90"
            >
              <TickedBrand size="sm" />
            </button>

            {demoMode && (
              <span className="inline-flex items-center rounded-full border border-ember-500/30 bg-ember-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ember-700 dark:border-ember-400/30 dark:bg-ember-400/15 dark:text-ember-300">
                Live Demo
              </span>
            )}

            <div className="ml-2 hidden items-center gap-2 md:flex">
              <span
                aria-live="polite"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-900/[0.08] bg-paper-elevated/80 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-ink-soft dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-[#C4BDB3]"
              >
                <ListTodo className="h-3 w-3 text-ember-500" aria-hidden="true" />
                {workspaceTotals.open} open
              </span>

              {workspaceTotals.overdue > 0 && (
                <button
                  type="button"
                  onClick={() => openSmartView("my-day")}
                  className="inline-flex items-center gap-1 rounded-full border border-ember-500/25 bg-ember-500/[0.1] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-ember-700 transition-colors hover:bg-ember-500/20 dark:text-ember-300"
                >
                  <AlertCircle className="h-3 w-3" aria-hidden="true" />
                  {workspaceTotals.overdue} overdue
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile & Compact Laptop Focus Studio Pill (< xl screens) */}
            <button
              type="button"
              onClick={() => setFocusSheetOpen(true)}
              aria-label="Open Focus Timer and Ambient Soundscapes"
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold shadow-atelier-xs transition-all xl:hidden ${
                focusSession.isRunning || focusSession.soundscape !== "off"
                  ? "border-ember-500/40 bg-ember-500/[0.12] text-ember-700 dark:border-ember-400/40 dark:bg-ember-400/15 dark:text-ember-300"
                  : "border-stone-900/10 bg-paper-elevated text-ink-soft hover:border-ember-500/40 hover:text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono text-[11px] tabular-nums">
                {focusSession.isRunning
                  ? focusSession.formattedTime
                  : "Focus"}
              </span>
              {focusSession.soundscape !== "off" && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 animate-pulse rounded-full bg-sage-500 dark:bg-sage-400"
                />
              )}
            </button>

            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open command palette (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-stone-900/10 bg-paper-elevated px-2.5 text-xs font-medium text-ink-soft shadow-atelier-xs transition-all hover:border-ember-500/40 hover:text-ink sm:px-3 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden lg:inline">Search or capture...</span>
              <kbd className="hidden items-center gap-0.5 rounded-md border border-stone-900/15 bg-paper px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted sm:inline-flex dark:border-white/15 dark:bg-white/[0.05] dark:text-[#9C958B]">
                <Command className="h-2.5 w-2.5" aria-hidden="true" />K
              </kbd>
            </button>

            {/* Admin Shortcut (only visible to allowlisted ADMIN_EMAILS) */}
            {!demoMode && currentUser.isAdmin && (
              <Link
                href="/admin"
                title="Open Founder Admin Dashboard"
                aria-label="Open Admin Dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ember-500/30 bg-ember-500/10 px-2.5 text-xs font-semibold text-ember-700 shadow-atelier-xs transition-all hover:border-ember-500/50 hover:bg-ember-500/15 dark:border-ember-400/30 dark:bg-ember-400/15 dark:text-ember-300 dark:hover:bg-ember-400/20"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Admin</span>
              </Link>
            )}

            {demoMode ? (
              <>
                <ThemeToggle />
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-xl border border-stone-900/10 bg-paper-elevated px-3 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-stone-900/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="btn-ink h-9 gap-1.5 px-3.5 text-xs"
                >
                  <span>Sign up free</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                {/* Account Settings / Export / Reminders Button */}
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  title="Account settings, reminders & export"
                  aria-label="Open account settings, reminders, and export"
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-stone-900/[0.08] bg-paper-elevated/85 px-2 py-1 shadow-atelier-xs transition-all hover:border-ember-500/40 sm:pl-1.5 sm:pr-3 dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:border-ember-400/40"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-ember-500 text-[10px] font-bold text-white"
                  >
                    {userInitials}
                  </span>
                  <span className="hidden max-w-[120px] truncate text-xs font-medium text-ink sm:inline dark:text-[#E5DFD5]">
                    {currentUser.name ?? currentUser.email}
                  </span>
                  {remindersEnabled ? (
                    <Bell
                      className="hidden h-3 w-3 text-sage-500 sm:inline dark:text-sage-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Settings
                      className="hidden h-3 w-3 text-ink-muted sm:inline"
                      aria-hidden="true"
                    />
                  )}
                </button>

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
              </>
            )}
          </div>
        </div>
      </header>

      {/* Interactive Demo Sandbox Banner */}
      {demoMode && (
        <div className="border-b border-ember-500/20 bg-ember-500/[0.08] dark:border-ember-400/20 dark:bg-ember-400/10">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <p className="flex items-center gap-2 text-ink dark:text-[#FAF7F2]">
              <Sparkles
                className="h-3.5 w-3.5 shrink-0 text-ember-600 dark:text-ember-400"
                aria-hidden="true"
              />
              <span>
                <strong>Interactive Sandbox:</strong> Add tasks, drag to
                reorder, test Focus soundscapes &amp; multi-line notes. Changes
                stay privately in your browser.
              </span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-900/15 bg-paper-elevated px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:border-ember-500/40 hover:text-ember-600 dark:border-white/15 dark:bg-white/[0.06] dark:text-[#FAF7F2] dark:hover:text-ember-300"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset demo
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-ink-soft transition-colors hover:text-ink dark:text-[#C4BDB3] dark:hover:text-white"
              >
                Overview page
              </Link>
            </div>
          </div>
        </div>
      )}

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
            onSelectView={openSmartView}
            onSelectList={openList}
            onCreateList={handleCreateList}
            onRenameList={handleRenameList}
            onRequestDeleteList={(list) => setListToDelete(list)}
            onRequestShareList={(list) => {
              if (demoMode) {
                showSuccess(
                  "Create a free account to share collections with collaborators."
                );
                return;
              }
              setShareModalListId(list.id);
            }}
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
                  onSelectView={openSmartView}
                  onSelectList={openList}
                  onCreateList={handleCreateList}
                  onRenameList={handleRenameList}
                  onRequestDeleteList={(list) => {
                    setMobileMenuOpen(false);
                    setListToDelete(list);
                  }}
                  onRequestShareList={(list) => {
                    setMobileMenuOpen(false);
                    if (demoMode) {
                      showSuccess(
                        "Create a free account to share collections with collaborators."
                      );
                      return;
                    }
                    setShareModalListId(list.id);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Center Main Canvas */}
        <main id="main-content" className="min-w-0 flex-1 pb-12">
          {!demoMode && !currentUser.emailVerified && !verifyBannerDismissed && (
            <div
              role="status"
              className="mx-auto mb-5 flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 shadow-atelier-xs animate-fade-in dark:border-amber-400/25 dark:bg-amber-400/10"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300"
                  aria-hidden="true"
                >
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink dark:text-[#FAF7F2]">
                    Verify your email address
                  </p>
                  <p className="truncate text-xs text-ink-soft dark:text-[#C4BDB3]">
                    Confirm{" "}
                    <span className="font-mono font-medium text-ink dark:text-[#FAF7F2]">
                      {currentUser.email}
                    </span>{" "}
                    to keep account recovery ready.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {verificationFallbackUrl && (
                  <Link
                    href={toLocalHref(verificationFallbackUrl)}
                    className="inline-flex items-center gap-1 rounded-xl bg-ember-500 px-3 py-1.5 text-xs font-semibold text-white shadow-atelier-xs transition-colors hover:bg-ember-600"
                  >
                    Verify now
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
                <button
                  type="button"
                  disabled={isResendingVerification}
                  onClick={() => void handleResendVerification()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/15 bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-ember-500/50 hover:text-ember-600 disabled:opacity-55 dark:border-white/15 dark:bg-white/[0.06] dark:text-[#FAF7F2] dark:hover:text-ember-300"
                >
                  {isResendingVerification ? (
                    <>
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      Sending...
                    </>
                  ) : (
                    "Resend link"
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyBannerDismissed(true)}
                  aria-label="Dismiss email verification reminder"
                  className="rounded-lg p-1 text-ink-muted transition-colors hover:bg-stone-900/10 hover:text-ink dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {activeView === "my-day" || activeView === "upcoming" ? (
            <SmartViewCanvas
              mode={activeView}
              lists={lists}
              dateStamp={dateStamp}
              focusedItemId={focusTarget?.item.id ?? null}
              onSelectList={openList}
              onToggleDone={handleToggleDone}
              onStartFocus={handleStartFocus}
              onInspectItem={(item) => setInspectedItemId(item.id)}
              onOpenShutdown={() => setShutdownOpen(true)}
            />
          ) : activeView === "overview" || !activeList ? (
            <DashboardOverview
              firstName={firstName}
              greeting={greeting}
              dateStamp={dateStamp}
              lists={lists}
              onSelectList={openList}
              onSelectView={openSmartView}
              onToggleDone={handleToggleDone}
              onQuickCreateList={triggerQuickCreateList}
            />
          ) : (
            <div className="mx-auto max-w-3xl">
              {/* Breadcrumb Bar */}
              <div className="mb-4 flex items-center justify-between px-1 animate-rise-in">
                <button
                  type="button"
                  onClick={() => openSmartView("overview")}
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
                  to capture ·{" "}
                  <kbd className="rounded border border-stone-900/15 px-1 py-0.5 text-[10px] dark:border-white/15">
                    Ctrl+K
                  </kbd>{" "}
                  to search
                </p>
              </div>

              {/* Active List Hero Card */}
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
                          {!activeList.isOwner && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/[0.07] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-soft dark:bg-white/[0.09] dark:text-[#C4BDB3]">
                              <Users className="h-3 w-3" aria-hidden="true" />
                              {activeList.accessRole}
                            </span>
                          )}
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
                    <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          if (demoMode) {
                            showSuccess(
                              "Create a free account to share collections with collaborators."
                            );
                            return;
                          }
                          setShareModalListId(activeList.id);
                        }}
                        aria-label={`Share ${activeList.title}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated px-3 py-1.5 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-ember-500/40 hover:text-ember-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-ember-300"
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {activeList.isOwner
                          ? activeList.shares.length > 0
                            ? `Shared (${activeList.shares.length})`
                            : "Share"
                          : "Access"}
                      </button>

                      {activeList.isOwner && (
                        <>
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
                        </>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* Tactile Quick-Capture Bar (hidden for read-only shared viewers) */}
              {canEditActiveList ? (
                <form
                  onSubmit={handleAddItem}
                  aria-label={`Add item to ${activeList.title}`}
                  className="atelier-surface relative z-20 mt-4 overflow-visible rounded-[22px] p-3 transition-all duration-200 focus-within:border-ember-500/60 focus-within:ring-4 focus-within:ring-ember-500/10 dark:focus-within:border-ember-400/50 dark:focus-within:ring-ember-400/15 animate-rise-in"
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
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewItemTitle(val);
                        if (!val.trim()) setKeepLiteralTitle(false);
                      }}
                      placeholder={`Add to ${activeList.title} (try "tomorrow !high weekly")...`}
                      maxLength={250}
                      className="block w-full bg-transparent py-2 text-sm font-medium text-ink placeholder-ink-muted focus:outline-none dark:text-[#FAF7F2] dark:placeholder-[#756F67]"
                    />
                  </div>

                  {/* Live Natural-Language Parsed Preview Pills */}
                  {parsedNewTask.hasTokens && (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ember-500/20 bg-ember-500/[0.06] px-3 py-1.5 animate-fade-in dark:border-ember-400/20 dark:bg-ember-400/10">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ember-700 dark:text-ember-300">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {keepLiteralTitle ? "Literal" : "Smart capture"}
                        </span>
                        {!keepLiteralTitle && (
                          <>
                            {parsedNewTask.dueDateLabel && !newItemDueDate && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                                <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                                {parsedNewTask.dueDateLabel}
                              </span>
                            )}
                            {parsedNewTask.priority &&
                              newItemPriority === "medium" && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10.5px] font-semibold capitalize ${
                                    parsedNewTask.priority === "high"
                                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                      : parsedNewTask.priority === "low"
                                        ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                                        : "bg-stone-900/10 text-ink-soft dark:bg-white/10 dark:text-[#C4BDB3]"
                                  }`}
                                >
                                  <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                                  {parsedNewTask.priority}
                                </span>
                              )}
                            {parsedNewTask.recurrence &&
                              newItemRecurrence === "none" && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-sage-500/15 px-2 py-0.5 font-mono text-[10.5px] font-semibold capitalize text-sage-500 dark:text-sage-400">
                                  <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                                  {parsedNewTask.recurrence}
                                </span>
                              )}
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setKeepLiteralTitle((prev) => !prev)}
                        className="font-mono text-[10px] font-semibold text-ink-soft underline hover:text-ink dark:text-[#B5AEA4] dark:hover:text-white"
                      >
                        {keepLiteralTitle ? "Auto-parse" : "Keep literal"}
                      </button>
                    </div>
                  )}

                  {showNotesField && (
                    <div className="mt-2.5 px-1 animate-fade-in">
                      <div className="mb-1 flex items-center justify-between">
                        <label
                          htmlFor="add-item-notes"
                          className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]"
                        >
                          Notes
                        </label>
                        <span className="font-mono text-[10px] tabular-nums text-ink-muted/80 dark:text-[#756F67]">
                          {newItemNotes.length}/4000
                        </span>
                      </div>
                      <textarea
                        id="add-item-notes"
                        rows={4}
                        value={newItemNotes}
                        onChange={(e) => setNewItemNotes(e.target.value)}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                            e.preventDefault();
                            e.currentTarget.form?.requestSubmit();
                          }
                        }}
                        placeholder="Add context, links, bullet points, or multi-line notes..."
                        maxLength={4000}
                        className="block min-h-[104px] w-full resize-y rounded-xl border border-stone-900/10 bg-paper/75 px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder-ink-muted transition-colors focus:border-ember-500/60 focus:bg-paper-elevated focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#E5DFD5] dark:placeholder-[#756F67]"
                      />
                      <p className="mt-1 font-mono text-[10px] text-ink-muted/80 dark:text-[#756F67]">
                        Press Enter for a new line · Ctrl+Enter to add task
                      </p>
                    </div>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-900/[0.06] pt-2.5 dark:border-white/[0.06]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DatePickerPopover
                        value={newItemDueDate}
                        onChange={setNewItemDueDate}
                      />
                      <PriorityPickerPopover
                        value={newItemPriority}
                        onChange={setNewItemPriority}
                      />
                      <RecurrencePickerPopover
                        value={newItemRecurrence}
                        onChange={setNewItemRecurrence}
                      />

                      {/* Notes Toggle */}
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
                        {newItemNotes ? "Notes" : "Notes"}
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
              ) : (
                <div className="mt-4 rounded-2xl border border-stone-900/10 bg-paper-elevated/70 px-4 py-3 text-xs text-ink-soft dark:border-white/10 dark:bg-white/[0.03] dark:text-[#A39C92]">
                  You have <strong>read-only (viewer)</strong> access to this shared collection.
                </div>
              )}

              {/* Segmented Filter Tabs + Sort Mode + Instant Search */}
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

                <div className="flex flex-wrap items-center gap-2">
                  {/* Sort Selector */}
                  <div className="relative flex items-center">
                    <label htmlFor="sort-items-select" className="sr-only">
                      Sort tasks
                    </label>
                    <ArrowUpDown
                      className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
                      aria-hidden="true"
                    />
                    <select
                      id="sort-items-select"
                      value={sortMode}
                      onChange={(e) => setSortMode(e.target.value as SortMode)}
                      className="rounded-xl border border-stone-900/[0.09] bg-paper-elevated/85 py-1.5 pl-8 pr-3 text-xs font-medium text-ink shadow-atelier-xs focus:border-ember-500/60 focus:outline-none dark:border-white/[0.08] dark:bg-obsidian-elevated dark:text-[#E5DFD5]"
                    >
                      <option value="manual">Manual order</option>
                      <option value="priority">Priority</option>
                      <option value="dueDate">Due date</option>
                      <option value="newest">Newest</option>
                    </select>
                  </div>

                  {/* Per-list search */}
                  <div className="relative flex-1 sm:w-44 sm:flex-none">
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
              </div>

              {canReorderActiveList && filteredAndSortedItems.length > 1 && (
                <p className="mt-2 px-1 font-mono text-[10px] text-ink-muted/80 dark:text-[#756F67]">
                  Tip: Drag tasks by the grip handle to reorder.
                </p>
              )}

              {/* Staggered Task Cards */}
              <section
                aria-label={`${activeList.title} items`}
                className="mt-3"
              >
                {filteredAndSortedItems.length === 0 ? (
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
                    {filteredAndSortedItems.map((item, idx) => (
                      <ItemRow
                        key={item.id}
                        item={item}
                        index={idx}
                        accentColor={activeList.color}
                        canEdit={canEditActiveList}
                        canReorder={canReorderActiveList}
                        isDragging={draggingItemId === item.id}
                        isDragOver={
                          dragOverItemId === item.id &&
                          draggingItemId !== item.id
                        }
                        isFocusedTask={focusTarget?.item.id === item.id}
                        onDragStartItem={(id) => setDraggingItemId(id)}
                        onDragOverItem={(e, id) => {
                          e.preventDefault();
                          if (dragOverItemId !== id) setDragOverItemId(id);
                        }}
                        onDropItem={(targetId) =>
                          void handleDropReorder(targetId)
                        }
                        onDragEndItem={() => {
                          setDraggingItemId(null);
                          setDragOverItemId(null);
                        }}
                        onToggleDone={handleToggleDone}
                        onUpdateItem={handleUpdateItem}
                        onDeleteItem={handleDeleteItem}
                        onAddSubtask={handleAddSubtask}
                        onToggleSubtask={handleToggleSubtask}
                        onDeleteSubtask={handleDeleteSubtask}
                        onStartFocus={(focused) =>
                          handleStartFocus(focused, activeList.title)
                        }
                        onInspectItem={(inspected) =>
                          setInspectedItemId(inspected.id)
                        }
                      />
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </main>

        {/* Right-Hand Focus Timer & Deadlines Companion Rail (Desktop XL) */}
        <FocusRail
          lists={lists}
          activeListId={activeView === "list" ? activeListId : null}
          focus={focusSession}
          focusTarget={focusTarget}
          openTaskOptions={openTaskOptions}
          onSelectList={openList}
          onSelectFocusTarget={setFocusTarget}
          onCompleteFocusedTask={handleToggleDone}
        />
      </div>

      {/* Mobile & Compact Laptop Focus Studio Sheet (< XL) */}
      <FocusSheetModal
        open={focusSheetOpen}
        focus={focusSession}
        focusTarget={focusTarget}
        openTaskOptions={openTaskOptions}
        onSelectFocusTarget={setFocusTarget}
        onCompleteFocusedTask={handleToggleDone}
        onClose={() => setFocusSheetOpen(false)}
      />

      {/* Calm Task Detail Slide-Over Inspector */}
      <TaskDetailDrawer
        item={inspectedContext?.item ?? null}
        listTitle={inspectedContext?.listTitle ?? ""}
        listColor={inspectedContext?.listColor ?? "#d95d39"}
        canEdit={inspectedContext?.canEdit ?? false}
        onClose={() => setInspectedItemId(null)}
        onToggleDone={handleToggleDone}
        onUpdateItem={handleUpdateItem}
        onDeleteItem={handleDeleteItem}
        onAddSubtask={handleAddSubtask}
        onToggleSubtask={handleToggleSubtask}
        onDeleteSubtask={handleDeleteSubtask}
        onStartFocus={handleStartFocus}
      />

      {/* Delete List Confirmation Modal */}
      <ConfirmModal
        open={Boolean(listToDelete)}
        title={
          listToDelete ? `Delete "${listToDelete.title}"?` : "Delete list?"
        }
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

      {/* Shared Collections Modal */}
      <ShareListModal
        list={shareModalList}
        currentUserId={currentUser.id}
        emailVerified={currentUser.emailVerified}
        verificationFallbackUrl={verificationFallbackUrl}
        isResendingVerification={isResendingVerification}
        onResendVerification={handleResendVerification}
        onClose={() => setShareModalListId(null)}
        onSharesUpdated={handleSharesUpdated}
        onLeftSharedList={handleLeftSharedList}
      />

      {/* Global Command Palette (Ctrl+K / Cmd+K) */}
      <CommandPalette
        open={commandPaletteOpen}
        lists={lists}
        activeListId={activeListId}
        onClose={() => setCommandPaletteOpen(false)}
        onSelectView={openSmartView}
        onSelectList={openList}
        onQuickCaptureTask={handlePaletteQuickCapture}
        onQuickCreateList={triggerQuickCreateList}
        onOpenSettings={() => {
          if (demoMode) {
            showSuccess(
              "Sign up for a free account to unlock reminders, export, and account settings."
            );
            return;
          }
          setSettingsOpen(true);
        }}
        onOpenShutdown={() => setShutdownOpen(true)}
        onOpenWalkthrough={() => setWalkthroughOpen(true)}
        onStartFocus={handleStartFocus}
      />

      {/* Optional First-Time Welcome Walkthrough */}
      <OnboardingWalkthroughModal
        open={walkthroughOpen}
        firstName={firstName}
        hasLists={lists.length > 0}
        onSkipOrFinish={dismissWalkthrough}
        onCreateStarterList={async () => {
          await handleCreateList("Personal", "#d95d39");
          dismissWalkthrough();
        }}
      />

      {/* Evening Shutdown Daily Wrap-Up Ritual */}
      <EveningShutdownModal
        open={shutdownOpen}
        lists={lists}
        dateStamp={dateStamp}
        onRolloverToTomorrow={handleRolloverToTomorrow}
        onClose={() => setShutdownOpen(false)}
      />

      {/* Account Settings, Reminders & Data Export Modal */}
      <AccountSettingsModal
        open={settingsOpen}
        user={currentUser}
        remindersEnabled={remindersEnabled}
        verificationFallbackUrl={verificationFallbackUrl}
        isResendingVerification={isResendingVerification}
        onResendVerification={handleResendVerification}
        onToggleReminders={handleToggleReminders}
        onSendTestReminder={() => showDueNotification(true)}
        onReplayWalkthrough={() => setWalkthroughOpen(true)}
        onUserUpdated={(updated) => setCurrentUser(updated)}
        onAccountDeleted={() => {
          setSettingsOpen(false);
          router.push("/login");
          router.refresh();
        }}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
