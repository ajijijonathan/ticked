import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { fetchAccessibleLists } from "@/lib/list-access";

function escapeCsvCell(value: string): string {
  // Neutralize spreadsheet formula injection (CSV/DDE injection)
  const neutralized = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const format = (url.searchParams.get("format") ?? "json").toLowerCase();
    const lists = await fetchAccessibleLists(user.id);
    const dateSlug = new Date().toISOString().slice(0, 10);

    if (format === "markdown" || format === "md") {
      const lines: string[] = [
        `# Ticked Export — ${user.name ?? user.email}`,
        `_Exported on ${new Date().toISOString()}_`,
        "",
      ];

      for (const list of lists) {
        const badge = list.isOwner ? "" : ` _(Shared by ${list.ownerEmail})_`;
        lines.push(`## ${list.title}${badge}`);
        lines.push("");
        if (list.items.length === 0) {
          lines.push("_No tasks in this collection._");
        } else {
          for (const item of list.items) {
            const box = item.isDone ? "[x]" : "[ ]";
            const meta: string[] = [];
            if (item.priority !== "medium") meta.push(`priority: ${item.priority}`);
            if (item.dueDate) meta.push(`due: ${item.dueDate.slice(0, 10)}`);
            if (item.recurrence !== "none") meta.push(`repeats: ${item.recurrence}`);
            const suffix = meta.length > 0 ? ` _(${meta.join(" · ")})_` : "";
            lines.push(`- ${box} **${item.title}**${suffix}`);
            if (item.notes) {
              const formattedNote = item.notes.replace(/\r?\n/g, "\n    ");
              lines.push(`  - Note: ${formattedNote}`);
            }
            for (const sub of item.subtasks) {
              lines.push(`  - ${sub.isDone ? "[x]" : "[ ]"} ${sub.title}`);
            }
          }
        }
        lines.push("");
      }

      return new NextResponse(lines.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="ticked-export-${dateSlug}.md"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format === "csv") {
      const rows: string[] = [
        [
          "Collection",
          "Access",
          "Task",
          "Status",
          "Priority",
          "Recurrence",
          "Due Date",
          "Notes",
          "Subtasks",
          "Completed At",
        ]
          .map(escapeCsvCell)
          .join(","),
      ];

      for (const list of lists) {
        for (const item of list.items) {
          const subtasksSummary = item.subtasks
            .map((s) => `${s.isDone ? "[x]" : "[ ]"} ${s.title}`)
            .join(" | ");
          rows.push(
            [
              list.title,
              list.accessRole,
              item.title,
              item.isDone ? "Done" : "Open",
              item.priority,
              item.recurrence,
              item.dueDate ? item.dueDate.slice(0, 10) : "",
              item.notes ?? "",
              subtasksSummary,
              item.completedAt ? item.completedAt.slice(0, 10) : "",
            ]
              .map(escapeCsvCell)
              .join(",")
          );
        }
      }

      return new NextResponse(rows.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="ticked-export-${dateSlug}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return new NextResponse(
      JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          account: { email: user.email, name: user.name },
          lists,
        },
        null,
        2
      ),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="ticked-export-${dateSlug}.json"`,
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/export error:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 }
    );
  }
}
