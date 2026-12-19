import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getListAccess, serializeItem } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { createItemSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ listId: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { listId } = await context.params;

    const access = await getListAccess(listId, user.id);
    if (!access) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }
    if (!access.canEditItems) {
      return NextResponse.json(
        { error: "You only have view access to this shared collection" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = createItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid item data" },
        { status: 400 }
      );
    }

    // Place newly created items cleanly at the top (lowest position - 1) unless explicitly specified
    let position = parsed.data.position;
    if (position === undefined) {
      const first = await prisma.item.findFirst({
        where: { listId: access.listId, userId: access.ownerUserId },
        orderBy: { position: "asc" },
        select: { position: true },
      });
      position = first ? Math.max(0, first.position) : 0;
      if (first) {
        await prisma.item.updateMany({
          where: { listId: access.listId, userId: access.ownerUserId },
          data: { position: { increment: 1 } },
        });
      }
    }

    const item = await prisma.item.create({
      data: {
        title: parsed.data.title,
        notes: parsed.data.notes ?? null,
        priority: parsed.data.priority,
        recurrence: parsed.data.recurrence,
        isDone: parsed.data.isDone,
        completedAt: parsed.data.isDone ? new Date() : null,
        position,
        dueDate: parsed.data.dueDate ?? null,
        listId: access.listId,
        userId: access.ownerUserId,
        ...(parsed.data.subtasks && parsed.data.subtasks.length > 0
          ? {
              subtasks: {
                create: parsed.data.subtasks.map((sub, idx) => ({
                  title: sub.title,
                  isDone: sub.isDone,
                  position: idx,
                })),
              },
            }
          : {}),
      },
      include: {
        subtasks: {
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    return NextResponse.json({ item: serializeItem(item) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/lists/[listId]/items error:", error);
    return NextResponse.json(
      { error: "Failed to add item" },
      { status: 500 }
    );
  }
}
