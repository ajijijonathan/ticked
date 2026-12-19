import { NextResponse } from "next/server";
import { clearSessionCookie, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { consumeAuthToken } from "@/lib/tokens";
import { resetPasswordSchema } from "@/lib/validation";

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`reset:ip:${ip}`, {
      limit: 10,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait a few minutes." },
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

    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid reset details" },
        { status: 400 }
      );
    }

    const consumed = await consumeAuthToken(
      parsed.data.token,
      "password_reset"
    );

    if (!consumed) {
      return NextResponse.json(
        {
          error:
            "This password reset link is invalid or has expired. Please request a new reset link.",
        },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const existingUser = await prisma.user.findUnique({
      where: { id: consumed.userId },
      select: { emailVerifiedAt: true },
    });

    await prisma.user.update({
      where: { id: consumed.userId },
      data: {
        passwordHash,
        // Increment sessionVersion so all existing sessions across every device are revoked
        sessionVersion: { increment: 1 },
        // Completing an emailed password reset also confirms ownership of the email address
        ...(existingUser && !existingUser.emailVerifiedAt
          ? { emailVerifiedAt: new Date() }
          : {}),
      },
    });

    const response = NextResponse.json(
      { reset: true, message: "Password updated. You can now sign in." },
      { status: 200 }
    );
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("POST /api/auth/reset-password error:", error);
    return NextResponse.json(
      { error: "Unable to reset password right now. Please try again." },
      { status: 500 }
    );
  }
}
