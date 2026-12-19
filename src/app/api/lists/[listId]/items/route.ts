import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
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

    // Strict tenant isolation: ensure target list belongs to the authenticated user
    const list = await prisma.list.findFirst({
      where: { id: listId, userId: user.id },
      select: { id: true },
    });

    if (!list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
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

    const item = await prisma.item.create({
      data: {
        title: parsed.data.title,
        notes: parsed.data.notes ?? null,
        dueDate: parsed.data.dueDate ?? null,
        listId: list.id,
        userId: user.id,
      },
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error("POST /api/lists/[listId]/items error:", error);
    return NextResponse.json(
      { error: "Failed to add item" },
      { status: 500 }
    );
  }
}
