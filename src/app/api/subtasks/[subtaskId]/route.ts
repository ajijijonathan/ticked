import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getItemAccess, serializeSubtask } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { updateSubtaskSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ subtaskId: string }>;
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

    const { subtaskId } = await context.params;
    const existing = await prisma.subtask.findUnique({
      where: { id: subtaskId },
      select: { id: true, itemId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
    }

    const access = await getItemAccess(existing.itemId, user.id);
    if (!access) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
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

    const parsed = updateSubtaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid subtask update" },
        { status: 400 }
      );
    }

    const updated = await prisma.subtask.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.isDone !== undefined
          ? { isDone: parsed.data.isDone }
          : {}),
      },
    });

    return NextResponse.json(
      { subtask: serializeSubtask(updated) },
      { status: 200 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
    }
    console.error("PATCH /api/subtasks/[subtaskId] error:", error);
    return NextResponse.json(
      { error: "Failed to update subtask" },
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

    const { subtaskId } = await context.params;
    const existing = await prisma.subtask.findUnique({
      where: { id: subtaskId },
      select: { id: true, itemId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
    }

    const access = await getItemAccess(existing.itemId, user.id);
    if (!access) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
    }
    if (!access.canEditItems) {
      return NextResponse.json(
        { error: "You only have view access to this shared collection" },
        { status: 403 }
      );
    }

    await prisma.subtask.delete({ where: { id: existing.id } });
    return NextResponse.json({ deletedId: subtaskId }, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Subtask not found" }, { status: 404 });
    }
    console.error("DELETE /api/subtasks/[subtaskId] error:", error);
    return NextResponse.json(
      { error: "Failed to delete subtask" },
      { status: 500 }
    );
  }
}
