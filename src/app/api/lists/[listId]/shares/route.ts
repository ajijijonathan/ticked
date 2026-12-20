import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getListAccess } from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { shareListSchema } from "@/lib/validation";

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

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
    const access = await getListAccess(listId, user.id);
    if (!access) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const shares = await prisma.listShare.findMany({
      where: { listId },
      orderBy: { createdAt: "asc" },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    });

    return NextResponse.json(
      {
        shares: shares.map((s) => ({
          id: s.id,
          listId: s.listId,
          userId: s.userId,
          role: s.role === "viewer" ? "viewer" : "editor",
          userEmail: s.user.email,
          userName: s.user.name,
          createdAt: s.createdAt.toISOString(),
        })),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/lists/[listId]/shares error:", error);
    return NextResponse.json(
      { error: "Failed to load collaborators" },
      { status: 500 }
    );
  }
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

    if (!user.emailVerified) {
      return NextResponse.json(
        {
          error:
            "Please verify your email address before sharing collections with others.",
          code: "EMAIL_VERIFICATION_REQUIRED",
        },
        { status: 403 }
      );
    }

    const inviteLimit = checkRateLimit(`share:user:${user.id}`, {
      limit: 20,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!inviteLimit.allowed) {
      return NextResponse.json(
        { error: "Too many share invitations. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(inviteLimit.retryAfterSeconds) },
        }
      );
    }

    const { listId } = await context.params;
    const access = await getListAccess(listId, user.id);
    if (!access) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }
    if (!access.canManageList) {
      return NextResponse.json(
        { error: "Only the collection owner can invite collaborators" },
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

    const parsed = shareListSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid invite details" },
        { status: 400 }
      );
    }

    if (parsed.data.email === user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "You already own this collection" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: { id: true, email: true, name: true },
    });

    if (!targetUser) {
      return NextResponse.json(
        {
          error:
            "No Ticked account found with that email. Ask them to sign up first.",
        },
        { status: 404 }
      );
    }

    const share = await prisma.listShare.upsert({
      where: {
        listId_userId: {
          listId,
          userId: targetUser.id,
        },
      },
      update: {
        role: parsed.data.role,
      },
      create: {
        listId,
        userId: targetUser.id,
        role: parsed.data.role,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true },
        },
      },
    });

    return NextResponse.json(
      {
        share: {
          id: share.id,
          listId: share.listId,
          userId: share.userId,
          role: share.role === "viewer" ? "viewer" : "editor",
          userEmail: share.user.email,
          userName: share.user.name,
          createdAt: share.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/lists/[listId]/shares error:", error);
    return NextResponse.json(
      { error: "Failed to share collection" },
      { status: 500 }
    );
  }
}
