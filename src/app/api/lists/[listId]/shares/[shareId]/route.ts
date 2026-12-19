import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getListAccess } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { updateShareRoleSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ listId: string; shareId: string }>;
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

    const { listId, shareId } = await context.params;
    const access = await getListAccess(listId, user.id);
    if (!access) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }
    if (!access.canManageList) {
      return NextResponse.json(
        { error: "Only the collection owner can change collaborator roles" },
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

    const parsed = updateShareRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid role" },
        { status: 400 }
      );
    }

    const existing = await prisma.listShare.findFirst({
      where: { id: shareId, listId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 });
    }

    const updated = await prisma.listShare.update({
      where: { id: existing.id },
      data: { role: parsed.data.role },
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
    });

    return NextResponse.json(
      {
        share: {
          id: updated.id,
          listId: updated.listId,
          userId: updated.userId,
          role: updated.role === "viewer" ? "viewer" : "editor",
          userEmail: updated.user.email,
          userName: updated.user.name,
          createdAt: updated.createdAt.toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/lists/[listId]/shares/[shareId] error:", error);
    return NextResponse.json(
      { error: "Failed to update collaborator role" },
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

    const { listId, shareId } = await context.params;
    const access = await getListAccess(listId, user.id);
    if (!access) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const share = await prisma.listShare.findFirst({
      where: { id: shareId, listId },
      select: { id: true, userId: true },
    });

    if (!share) {
      return NextResponse.json({ error: "Share not found" }, { status: 404 });
    }

    // Either the list owner can revoke anyone, OR a collaborator can remove themselves (leave)
    if (!access.canManageList && share.userId !== user.id) {
      return NextResponse.json(
        { error: "You do not have permission to remove this collaborator" },
        { status: 403 }
      );
    }

    await prisma.listShare.delete({ where: { id: share.id } });
    return NextResponse.json({ deletedId: shareId }, { status: 200 });
  } catch (error) {
    console.error("DELETE /api/lists/[listId]/shares/[shareId] error:", error);
    return NextResponse.json(
      { error: "Failed to remove collaborator" },
      { status: 500 }
    );
  }
}
