import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { computeNextRecurrenceDate } from "@/lib/dates";
import { getItemAccess, serializeItem } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import type { Recurrence } from "@/lib/types";
import { updateItemSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ itemId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { itemId } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = updateItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid item update" },
        { status: 400 }
      );
    }

    const access = await getItemAccess(itemId, user.id);
    if (!access) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    if (!access.canEditItems) {
      return NextResponse.json(
        { error: "You only have view access to this shared collection" },
        { status: 403 }
      );
    }

    const before = await prisma.item.findUnique({
      where: { id: access.itemId },
      include: {
        subtasks: {
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    if (!before) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const transitioningToDone =
      parsed.data.isDone === true && before.isDone === false;
    const transitioningToOpen =
      parsed.data.isDone === false && before.isDone === true;

    const effectiveRecurrence = (parsed.data.recurrence ??
      before.recurrence) as Recurrence;

    const updated = await prisma.item.update({
      where: { id: before.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.priority !== undefined
          ? { priority: parsed.data.priority }
          : {}),
        ...(parsed.data.recurrence !== undefined
          ? { recurrence: parsed.data.recurrence }
          : {}),
        ...(parsed.data.position !== undefined
          ? { position: parsed.data.position }
          : {}),
        ...(parsed.data.dueDate !== undefined
          ? { dueDate: parsed.data.dueDate }
          : {}),
        ...(parsed.data.isDone !== undefined
          ? {
              isDone: parsed.data.isDone,
              completedAt: transitioningToDone
                ? new Date()
                : transitioningToOpen
                  ? null
                  : before.completedAt,
            }
          : {}),
      },
      include: {
        subtasks: {
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    // Auto-create the next occurrence when completing a recurring task
    let nextItem = null;
    if (transitioningToDone && effectiveRecurrence !== "none") {
      const nextDueDate = computeNextRecurrenceDate(
        updated.dueDate,
        effectiveRecurrence
      );

      await prisma.item.updateMany({
        where: { listId: access.listId, userId: access.ownerUserId },
        data: { position: { increment: 1 } },
      });

      const spawned = await prisma.item.create({
        data: {
          title: updated.title,
          notes: updated.notes,
          priority: updated.priority,
          recurrence: effectiveRecurrence,
          isDone: false,
          position: 0,
          dueDate: nextDueDate,
          listId: access.listId,
          userId: access.ownerUserId,
          ...(before.subtasks.length > 0
            ? {
                subtasks: {
                  create: before.subtasks.map((sub, idx) => ({
                    title: sub.title,
                    isDone: false,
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

      nextItem = serializeItem(spawned);
    }

    return NextResponse.json(
      { item: serializeItem(updated), nextItem },
      { status: 200 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    console.error("PATCH /api/items/[itemId] error:", error);
    return NextResponse.json(
      { error: "Failed to update item" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { itemId } = await context.params;
    const access = await getItemAccess(itemId, user.id);
    if (!access) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    if (!access.canEditItems) {
      return NextResponse.json(
        { error: "You only have view access to this shared collection" },
        { status: 403 }
      );
    }

    const deleted = await prisma.item.deleteMany({
      where: { id: access.itemId, userId: access.ownerUserId },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    return NextResponse.json({ deletedId: itemId }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/items/[itemId] error:", error);
    return NextResponse.json(
      { error: "Failed to delete item" },
      { status: 500 }
    );
  }
}
