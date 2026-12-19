import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateListSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ listId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const { listId } = await context.params;

    const list = await prisma.list.findFirst({
      where: { id: listId, userId: user.id },
      include: {
        items: {
          where: { userId: user.id },
          orderBy: [{ isDone: "asc" }, { createdAt: "desc" }],
        },
      },
    });

    if (!list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    return NextResponse.json({ list }, { status: 200 });
  } catch (error) {
    console.error("GET /api/lists/[listId] error:", error);
    return NextResponse.json(
      { error: "Failed to load list" },
      { status: 500 }
    );
  }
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

    const { listId } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = updateListSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid list update" },
        { status: 400 }
      );
    }

    const existing = await prisma.list.findFirst({
      where: { id: listId, userId: user.id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const updated = await prisma.list.update({
      where: {
        id_userId: {
          id: listId,
          userId: user.id,
        },
      },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.color !== undefined ? { color: parsed.data.color } : {}),
      },
      include: {
        items: {
          where: { userId: user.id },
          orderBy: [{ isDone: "asc" }, { createdAt: "desc" }],
        },
      },
    });

    return NextResponse.json({ list: updated }, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }
    console.error("PATCH /api/lists/[listId] error:", error);
    return NextResponse.json(
      { error: "Failed to update list" },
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

    const { listId } = await context.params;

    const deleted = await prisma.list.deleteMany({
      where: { id: listId, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    return NextResponse.json({ deletedId: listId }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/lists/[listId] error:", error);
    return NextResponse.json(
      { error: "Failed to delete list" },
      { status: 500 }
    );
  }
}
