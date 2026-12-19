import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getListAccess } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { reorderItemsSchema } from "@/lib/validation";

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

    const parsed = reorderItemsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reorder payload" },
        { status: 400 }
      );
    }

    const { itemIds } = parsed.data;

    // Update positions atomically, strictly scoped to this list & owner
    await prisma.$transaction(
      itemIds.map((id, index) =>
        prisma.item.updateMany({
          where: {
            id,
            listId: access.listId,
            userId: access.ownerUserId,
          },
          data: { position: index },
        })
      )
    );

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("POST /api/lists/[listId]/reorder error:", error);
    return NextResponse.json(
      { error: "Failed to reorder items" },
      { status: 500 }
    );
  }
}
