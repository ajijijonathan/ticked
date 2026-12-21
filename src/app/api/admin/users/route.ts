import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/admin";
import { getAdminDashboardData } from "@/lib/admin-analytics";
import { checkRateLimit } from "@/lib/rate-limit";

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

function escapeCsvCell(value: string): string {
  const neutralized = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export async function GET(request: Request) {
  try {
    const admin = await requireAdminUser();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const limit = checkRateLimit(`admin:users:${admin.id}`, {
      limit: 60,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many admin requests. Please wait a moment." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }

    const data = await getAdminDashboardData();
    const url = new URL(request.url);
    const format = (url.searchParams.get("format") ?? "json").toLowerCase();

    if (format === "csv") {
      const dateSlug = new Date().toISOString().slice(0, 10);
      const header = [
        "Name",
        "Email",
        "Verified",
        "Auth Methods",
        "Collections",
        "Shared Access",
        "Total Tasks",
        "Completed Tasks",
        "Open Tasks",
        "Last Active (UTC)",
        "Last Login (UTC)",
        "Joined (UTC)",
      ]
        .map(escapeCsvCell)
        .join(",");

      const rows = data.users.map((u) => {
        const methods: string[] = [];
        if (u.hasPassword) methods.push("Email");
        if (u.providers.includes("google")) methods.push("Google");

        return [
          u.name ?? "",
          u.email,
          u.emailVerified ? "Yes" : "No",
          methods.join(" + ") || "None",
          String(u.listsCount),
          String(u.sharedListsCount),
          String(u.totalTasks),
          String(u.completedTasks),
          String(u.openTasks),
          u.lastActiveAt ?? "",
          u.lastLoginAt ?? "",
          u.createdAt,
        ]
          .map(escapeCsvCell)
          .join(",");
      });

      return new NextResponse([header, ...rows].join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="ticked-users-${dateSlug}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      { data },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Failed to load admin analytics" },
      { status: 500 }
    );
  }
}
