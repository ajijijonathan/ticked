import { prisma } from "./prisma";

export interface AdminOverviewStats {
  totalUsers: number;
  verifiedUsers: number;
  googleUsers: number;
  emailPasswordUsers: number;
  signupsToday: number;
  signups7d: number;
  signups30d: number;
  active24h: number;
  active7d: number;
  active30d: number;
  totalLists: number;
  sharedConnections: number;
  totalTasks: number;
  completedTasks: number;
  tasksCompleted7d: number;
}

export interface AdminDailyPoint {
  date: string;
  label: string;
  signups: number;
  completedTasks: number;
}

export interface AdminUserRow {
  id: string;
  name: string | null;
  email: string;
  emailVerified: boolean;
  hasPassword: boolean;
  providers: string[];
  listsCount: number;
  sharedListsCount: number;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  lastLoginAt: string | null;
  lastActiveAt: string | null;
  createdAt: string;
}

export interface AdminDashboardData {
  generatedAt: string;
  stats: AdminOverviewStats;
  dailyTrend: AdminDailyPoint[];
  users: AdminUserRow[];
}

function toUtcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(isoDay: string): string {
  const [year, month, day] = isoDay.split("-").map(Number);
  const d = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const now = new Date();
  const msDay = 24 * 60 * 60 * 1000;
  const startOfTodayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
  const ago24h = new Date(now.getTime() - msDay);
  const ago7d = new Date(now.getTime() - 7 * msDay);
  const ago30d = new Date(now.getTime() - 30 * msDay);
  const trendStart = new Date(startOfTodayUtc.getTime() - 13 * msDay);

  const [
    rawUsers,
    doneCountsByUser,
    totalLists,
    sharedConnections,
    totalTasks,
    completedTasks,
    recentCompletions,
  ] = await Promise.all([
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        passwordHash: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        lastActiveAt: true,
        createdAt: true,
        oauthAccounts: {
          select: { provider: true },
        },
        _count: {
          select: {
            lists: true,
            items: true,
            sharedLists: true,
          },
        },
      },
    }),
    prisma.item.groupBy({
      by: ["userId"],
      where: { isDone: true },
      _count: { _all: true },
    }),
    prisma.list.count(),
    prisma.listShare.count(),
    prisma.item.count(),
    prisma.item.count({ where: { isDone: true } }),
    prisma.item.findMany({
      where: {
        completedAt: { gte: trendStart },
      },
      select: { completedAt: true },
    }),
  ]);

  const doneMap = new Map<string, number>();
  for (const row of doneCountsByUser) {
    doneMap.set(row.userId, row._count._all);
  }

  // Initialize 14-day buckets (oldest -> newest)
  const trendMap = new Map<string, AdminDailyPoint>();
  for (let i = 13; i >= 0; i -= 1) {
    const dayDate = new Date(startOfTodayUtc.getTime() - i * msDay);
    const key = toUtcDayKey(dayDate);
    trendMap.set(key, {
      date: key,
      label: formatDayLabel(key),
      signups: 0,
      completedTasks: 0,
    });
  }

  let verifiedUsers = 0;
  let googleUsers = 0;
  let emailPasswordUsers = 0;
  let signupsToday = 0;
  let signups7d = 0;
  let signups30d = 0;
  let active24h = 0;
  let active7d = 0;
  let active30d = 0;

  const users: AdminUserRow[] = rawUsers.map((u) => {
    const emailVerified = Boolean(u.emailVerifiedAt);
    const hasPassword = Boolean(u.passwordHash);
    const providers = u.oauthAccounts.map((a) => a.provider);
    const hasGoogle = providers.includes("google");

    if (emailVerified) verifiedUsers += 1;
    if (hasGoogle) googleUsers += 1;
    if (hasPassword) emailPasswordUsers += 1;

    if (u.createdAt >= startOfTodayUtc) signupsToday += 1;
    if (u.createdAt >= ago7d) signups7d += 1;
    if (u.createdAt >= ago30d) signups30d += 1;

    const activityAnchor = u.lastActiveAt ?? u.lastLoginAt ?? u.createdAt;
    if (activityAnchor >= ago24h) active24h += 1;
    if (activityAnchor >= ago7d) active7d += 1;
    if (activityAnchor >= ago30d) active30d += 1;

    const signupBucket = trendMap.get(toUtcDayKey(u.createdAt));
    if (signupBucket) {
      signupBucket.signups += 1;
    }

    const doneCount = doneMap.get(u.id) ?? 0;
    const totalUserTasks = u._count.items;

    return {
      id: u.id,
      name: u.name,
      email: u.email,
      emailVerified,
      hasPassword,
      providers,
      listsCount: u._count.lists,
      sharedListsCount: u._count.sharedLists,
      totalTasks: totalUserTasks,
      completedTasks: doneCount,
      openTasks: Math.max(0, totalUserTasks - doneCount),
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      lastActiveAt: u.lastActiveAt ? u.lastActiveAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
    };
  });

  let tasksCompleted7d = 0;
  for (const row of recentCompletions) {
    if (!row.completedAt) continue;
    if (row.completedAt >= ago7d) {
      tasksCompleted7d += 1;
    }
    const bucket = trendMap.get(toUtcDayKey(row.completedAt));
    if (bucket) {
      bucket.completedTasks += 1;
    }
  }

  return {
    generatedAt: now.toISOString(),
    stats: {
      totalUsers: rawUsers.length,
      verifiedUsers,
      googleUsers,
      emailPasswordUsers,
      signupsToday,
      signups7d,
      signups30d,
      active24h,
      active7d,
      active30d,
      totalLists,
      sharedConnections,
      totalTasks,
      completedTasks,
      tasksCompleted7d,
    },
    dailyTrend: Array.from(trendMap.values()),
    users,
  };
}
