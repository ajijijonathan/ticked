import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getItemAccess, serializeSubtask } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { createSubtaskSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ itemId: string }>;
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

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = createSubtaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid subtask data" },
        { status: 400 }
      );
    }

    const lastSub = await prisma.subtask.findFirst({
      where: { itemId: access.itemId },
      orderBy: { position: "desc" },
      select: { position: true },
    });

    const subtask = await prisma.subtask.create({
      data: {
        title: parsed.data.title,
        position: lastSub ? lastSub.position + 1 : 0,
        itemId: access.itemId,
      },
    });

    return NextResponse.json(
      { subtask: serializeSubtask(subtask) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/items/[itemId]/subtasks error:", error);
    return NextResponse.json(
      { error: "Failed to add subtask" },
      { status: 500 }
    );
  }
}
