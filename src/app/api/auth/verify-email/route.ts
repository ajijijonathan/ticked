import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { consumeAuthToken } from "@/lib/tokens";
import { verifyEmailSchema } from "@/lib/validation";

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`verify:ip:${ip}`, {
      limit: 15,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(limit.retryAfterSeconds) },
        }
      );
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid verification token",
        },
        { status: 400 }
      );
    }

    const consumed = await consumeAuthToken(
      parsed.data.token,
      "email_verification"
    );

    if (!consumed) {
      return NextResponse.json(
        {
          error:
            "This verification link is invalid or has expired. Please request a new link from your workspace.",
        },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: consumed.userId },
      data: { emailVerifiedAt: new Date() },
    });

    return NextResponse.json({ verified: true }, { status: 200 });
  } catch (error) {
    console.error("POST /api/auth/verify-email error:", error);
    return NextResponse.json(
      { error: "Unable to verify your email right now. Please try again." },
      { status: 500 }
    );
  }
}
