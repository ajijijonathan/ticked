"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { AdminDashboardData, AdminUserRow } from "@/lib/admin-analytics";
import type { UserSummary } from "@/lib/types";
import { AmbientCanvas } from "./AmbientCanvas";
import { ThemeToggle } from "./ThemeProvider";
import { TickedBrand } from "./TickedLogo";
import { useToast } from "./ToastProvider";

interface AdminDashboardClientProps {
  adminUser: UserSummary;
  initialData: AdminDashboardData;
}

type UserFilter = "all" | "active7d" | "verified" | "unverified" | "google";
type UserSort = "newest" | "lastActive" | "tasks" | "name";
type ChartMetric = "signups" | "completedTasks";

function getInitials(name: string | null, email: string): string {
  if (name && name.trim().length > 0) {
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "Never";
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return "Unknown";
  const diffMs = Date.now() - time;
  if (diffMs < 60_000) return "Just now";
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  if (diffMonths < 12) return `${diffMonths}mo ago`;
  return `${Math.floor(diffMonths / 12)}y ago`;
}

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getActivityTimestamp(user: AdminUserRow): number {
  const iso = user.lastActiveAt ?? user.lastLoginAt ?? user.createdAt;
  const ts = new Date(iso).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

export function AdminDashboardClient({
  adminUser,
  initialData,
}: AdminDashboardClientProps) {
  const { showError, showSuccess } = useToast();
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [sort, setSort] = useState<UserSort>("newest");
  const [chartMetric, setChartMetric] = useState<ChartMetric>("signups");

  const { stats, dailyTrend, users } = data;

  const verifiedPct =
    stats.totalUsers > 0
      ? Math.round((stats.verifiedUsers / stats.totalUsers) * 100)
      : 0;
  const completionPct =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.data) {
        showError(body.error ?? "Could not refresh admin metrics.");
        return;
      }
      setData(body.data as AdminDashboardData);
      showSuccess("Dashboard refreshed.");
    } catch {
      showError("Network error while refreshing dashboard.");
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    const list = users.filter((u) => {
      if (filter === "verified" && !u.emailVerified) return false;
      if (filter === "unverified" && u.emailVerified) return false;
      if (filter === "google" && !u.providers.includes("google")) return false;
      if (filter === "active7d" && getActivityTimestamp(u) < sevenDaysAgo) {
        return false;
      }
      if (q) {
        const hay = `${u.name ?? ""} ${u.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sort === "lastActive") {
        return getActivityTimestamp(b) - getActivityTimestamp(a);
      }
      if (sort === "tasks") {
        if (b.totalTasks !== a.totalTasks) return b.totalTasks - a.totalTasks;
        return b.completedTasks - a.completedTasks;
      }
      if (sort === "name") {
        const an = (a.name ?? a.email).toLowerCase();
        const bn = (b.name ?? b.email).toLowerCase();
        return an.localeCompare(bn);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    return sorted;
  }, [users, search, filter, sort]);

  const chartMax = useMemo(() => {
    let max = 1;
    for (const point of dailyTrend) {
      const val =
        chartMetric === "signups" ? point.signups : point.completedTasks;
      if (val > max) max = val;
    }
    return max;
  }, [dailyTrend, chartMetric]);

  const chartTotal = useMemo(() => {
    return dailyTrend.reduce(
      (sum, point) =>
        sum + (chartMetric === "signups" ? point.signups : point.completedTasks),
      0
    );
  }, [dailyTrend, chartMetric]);

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden">
      <AmbientCanvas intensity="subtle" />

      {/* Frosted Admin Header */}
      <header className="atelier-glass-bar sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="group flex items-center transition-opacity hover:opacity-90"
            >
              <TickedBrand size="sm" />
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full border border-ember-500/30 bg-ember-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ember-700 dark:border-ember-400/30 dark:bg-ember-400/15 dark:text-ember-300">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={isRefreshing}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated px-3 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-ember-500/40 hover:text-ink disabled:opacity-50 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <a
              href="/api/admin/users?format=csv"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated px-3 text-xs font-semibold text-ink-soft shadow-atelier-xs transition-all hover:border-ember-500/40 hover:text-ink dark:border-white/10 dark:bg-white/[0.05] dark:text-[#C4BDB3] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export CSV</span>
            </a>

            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-900/10 bg-paper-elevated px-3 text-xs font-semibold text-ink shadow-atelier-xs transition-all hover:border-ember-500/40 dark:border-white/10 dark:bg-white/[0.05] dark:text-[#FAF7F2] dark:hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Workspace</span>
            </Link>

            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {/* Title Banner */}
        <section className="flex flex-wrap items-end justify-between gap-4 animate-rise-in">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ember-600 dark:text-ember-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Founder Control Center
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl dark:text-[#FAF7F2]">
              User Directory &amp; Growth
            </h1>
            <p className="mt-1 text-sm text-ink-soft dark:text-[#A39C92]">
              Signed in as{" "}
              <span className="font-mono text-xs text-ink dark:text-[#E5DFD5]">
                {adminUser.email}
              </span>{" "}
              · Updated {formatRelativeTime(data.generatedAt)}
            </p>
          </div>
        </section>

        {/* KPI Cards Grid */}
        <section
          aria-label="Key metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-rise-in"
          style={{ animationDelay: "50ms" }}
        >
          {/* Total Users */}
          <div className="atelier-surface rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                Total Users
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ember-500/15 text-ember-600 dark:bg-ember-400/15 dark:text-ember-300">
                <Users className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
              {stats.totalUsers}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
              <span className="rounded-full bg-sage-500/15 px-2 py-0.5 font-semibold text-sage-500 dark:text-sage-400">
                +{stats.signupsToday} today
              </span>
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                +{stats.signups7d} (7d)
              </span>
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                +{stats.signups30d} (30d)
              </span>
            </div>
          </div>

          {/* Active Users */}
          <div className="atelier-surface rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                Active (24h DAU)
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-500/15 text-sage-500 dark:bg-sage-400/15 dark:text-sage-400">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
              {stats.active24h}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                {stats.active7d} WAU (7d)
              </span>
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                {stats.active30d} MAU (30d)
              </span>
            </div>
          </div>

          {/* Verified & Auth Mix */}
          <div className="atelier-surface rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                Verified Accounts
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300">
                <Mail className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <p className="text-3xl font-semibold tabular-nums tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                {verifiedPct}%
              </p>
              <span className="font-mono text-xs text-ink-muted dark:text-[#8E877E]">
                ({stats.verifiedUsers}/{stats.totalUsers})
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                {stats.googleUsers} Google
              </span>
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                {stats.emailPasswordUsers} Email/Pass
              </span>
            </div>
          </div>

          {/* Workspace Volume */}
          <div className="atelier-surface rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:text-[#8E877E]">
                Tasks &amp; Collections
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <p className="text-3xl font-semibold tabular-nums tracking-[-0.03em] text-ink dark:text-[#FAF7F2]">
                {stats.totalTasks}
              </p>
              <span className="font-mono text-xs text-sage-500 dark:text-sage-400">
                {completionPct}% done
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                {stats.totalLists} lists
              </span>
              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                {stats.tasksCompleted7d} ticked (7d)
              </span>
            </div>
          </div>
        </section>

        {/* 14-Day Growth & Activity Trend */}
        <section
          aria-label="14-day trend"
          className="atelier-surface rounded-[24px] p-5 sm:p-6 animate-rise-in"
          style={{ animationDelay: "90ms" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-ink dark:text-[#FAF7F2]">
                <BarChart3
                  className="h-4 w-4 text-ember-500"
                  aria-hidden="true"
                />
                Last 14 Days ·{" "}
                {chartMetric === "signups" ? "New Signups" : "Tasks Completed"}
              </h2>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted dark:text-[#8E877E]">
                {chartTotal}{" "}
                {chartMetric === "signups"
                  ? "new accounts"
                  : "completed tasks"}{" "}
                over the past 14 UTC days
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-stone-900/[0.08] bg-stone-900/[0.05] p-1 dark:border-white/[0.08] dark:bg-white/[0.04]">
              <button
                type="button"
                onClick={() => setChartMetric("signups")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  chartMetric === "signups"
                    ? "bg-paper-elevated text-ink shadow-atelier-xs dark:bg-[#262320] dark:text-[#FAF7F2]"
                    : "text-ink-soft hover:text-ink dark:text-[#9C958B] dark:hover:text-white"
                }`}
              >
                Signups
              </button>
              <button
                type="button"
                onClick={() => setChartMetric("completedTasks")}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  chartMetric === "completedTasks"
                    ? "bg-paper-elevated text-ink shadow-atelier-xs dark:bg-[#262320] dark:text-[#FAF7F2]"
                    : "text-ink-soft hover:text-ink dark:text-[#9C958B] dark:hover:text-white"
                }`}
              >
                Tasks Completed
              </button>
            </div>
          </div>

          <div className="mt-6 flex h-36 items-end gap-1.5 sm:gap-2.5">
            {dailyTrend.map((point) => {
              const value =
                chartMetric === "signups"
                  ? point.signups
                  : point.completedTasks;
              const heightPct =
                value > 0 ? Math.max(10, Math.round((value / chartMax) * 100)) : 4;

              return (
                <div
                  key={point.date}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  title={`${point.label}: ${value} ${chartMetric === "signups" ? "signups" : "completed tasks"}`}
                >
                  <span className="font-mono text-[10px] font-semibold tabular-nums text-ink-soft opacity-75 transition-opacity group-hover:opacity-100 dark:text-[#C4BDB3]">
                    {value > 0 ? value : ""}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        value > 0
                          ? chartMetric === "signups"
                            ? "bg-ember-500/80 group-hover:bg-ember-500 dark:bg-ember-400/80 dark:group-hover:bg-ember-400"
                            : "bg-sage-500/80 group-hover:bg-sage-500 dark:bg-sage-400/80 dark:group-hover:bg-sage-400"
                          : "bg-stone-900/[0.06] dark:bg-white/[0.06]"
                      }`}
                    />
                  </div>
                  <span className="truncate font-mono text-[9.5px] text-ink-muted dark:text-[#7E786F]">
                    {point.label.split(" ")[1]}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* User Directory */}
        <section
          aria-label="Registered users"
          className="atelier-surface rounded-[24px] p-5 sm:p-6 animate-rise-in"
          style={{ animationDelay: "130ms" }}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink dark:text-[#FAF7F2]">
                All Users ({filteredUsers.length}
                {filteredUsers.length !== users.length
                  ? ` of ${users.length}`
                  : ""}
                )
              </h2>
              <p className="text-xs text-ink-muted dark:text-[#8E877E]">
                Track signups, verification status, task engagement, and recency.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-56 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name or email..."
                  aria-label="Search users"
                  className="w-full rounded-xl border border-stone-900/10 bg-paper/80 py-1.5 pl-8 pr-3 text-xs text-ink placeholder-ink-muted focus:border-ember-500/60 focus:outline-none dark:border-white/10 dark:bg-white/[0.04] dark:text-[#FAF7F2] dark:placeholder-[#756F67]"
                />
              </div>

              <div className="relative flex items-center">
                <ArrowUpDown
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
                  aria-hidden="true"
                />
                <select
                  aria-label="Sort users"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as UserSort)}
                  className="rounded-xl border border-stone-900/10 bg-paper-elevated py-1.5 pl-8 pr-3 text-xs font-medium text-ink focus:border-ember-500/60 focus:outline-none dark:border-white/10 dark:bg-obsidian-elevated dark:text-[#E5DFD5]"
                >
                  <option value="newest">Newest joined</option>
                  <option value="lastActive">Last active</option>
                  <option value="tasks">Most tasks</option>
                  <option value="name">Name (A-Z)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "active7d", label: "Active 7d" },
                { id: "verified", label: "Verified" },
                { id: "unverified", label: "Unverified" },
                { id: "google", label: "Google" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-ember-500 text-white shadow-atelier-xs"
                      : "border border-stone-900/10 bg-paper/75 text-ink-soft hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-[#B5AEA4] dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {filteredUsers.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-stone-900/15 px-6 py-10 text-center dark:border-white/15">
              <p className="text-sm font-medium text-ink dark:text-[#FAF7F2]">
                No users match your current filter.
              </p>
              <p className="mt-1 text-xs text-ink-muted dark:text-[#8E877E]">
                Try clearing the search query or switching filter tabs.
              </p>
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-stone-900/[0.08] font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted dark:border-white/[0.08] dark:text-[#8E877E]">
                    <th className="pb-3 pr-4">User</th>
                    <th className="pb-3 pr-4">Status &amp; Auth</th>
                    <th className="pb-3 pr-4">Collections</th>
                    <th className="pb-3 pr-4">Tasks</th>
                    <th className="pb-3 pr-4">Last Active</th>
                    <th className="pb-3 text-right">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-900/[0.06] text-xs dark:divide-white/[0.06]">
                  {filteredUsers.map((u) => {
                    const userPct =
                      u.totalTasks > 0
                        ? Math.round((u.completedTasks / u.totalTasks) * 100)
                        : 0;
                    const lastSeenIso =
                      u.lastActiveAt ?? u.lastLoginAt ?? u.createdAt;
                    return (
                      <tr
                        key={u.id}
                        className="transition-colors hover:bg-stone-900/[0.025] dark:hover:bg-white/[0.025]"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ember-500/15 font-mono text-[11px] font-bold text-ember-700 dark:bg-ember-400/20 dark:text-ember-300">
                              {getInitials(u.name, u.email)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink dark:text-[#FAF7F2]">
                                {u.name || "Unnamed user"}
                              </p>
                              <p className="truncate font-mono text-[11px] text-ink-muted dark:text-[#8E877E]">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 pr-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {u.emailVerified ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-sage-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sage-500 dark:text-sage-400">
                                <CheckCircle2
                                  className="h-2.5 w-2.5"
                                  aria-hidden="true"
                                />
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                                Unverified
                              </span>
                            )}
                            {u.providers.includes("google") && (
                              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                                Google
                              </span>
                            )}
                            {u.hasPassword && (
                              <span className="rounded-full bg-stone-900/[0.06] px-2 py-0.5 font-mono text-[10px] font-medium text-ink-soft dark:bg-white/[0.07] dark:text-[#B5AEA4]">
                                Email
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 pr-4 font-mono tabular-nums text-ink dark:text-[#E5DFD5]">
                          {u.listsCount}
                          {u.sharedListsCount > 0 && (
                            <span className="ml-1.5 text-[10px] text-ink-muted dark:text-[#8E877E]">
                              (+{u.sharedListsCount} shared)
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 pr-4">
                          <div className="w-28 space-y-1">
                            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                              <span className="font-semibold text-ink dark:text-[#FAF7F2]">
                                {u.completedTasks}/{u.totalTasks}
                              </span>
                              <span className="text-[10px] text-ink-muted dark:text-[#8E877E]">
                                {userPct}%
                              </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.08] dark:bg-white/[0.08]">
                              <div
                                className="h-full rounded-full bg-ember-500 dark:bg-ember-400"
                                style={{ width: `${userPct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td
                          className="py-3.5 pr-4 font-mono text-[11px] text-ink-soft dark:text-[#C4BDB3]"
                          title={lastSeenIso}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Clock
                              className="h-3 w-3 text-ink-muted"
                              aria-hidden="true"
                            />
                            {formatRelativeTime(lastSeenIso)}
                          </span>
                        </td>

                        <td
                          className="py-3.5 text-right font-mono text-[11px] text-ink-muted dark:text-[#8E877E]"
                          title={u.createdAt}
                        >
                          {formatShortDate(u.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
