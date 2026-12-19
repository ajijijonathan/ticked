import { NextResponse } from "next/server";
import {
  getRequestOrigin,
  isResendConfigured,
  sendPasswordResetEmail,
} from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createAuthToken, isWithinTokenCooldown } from "@/lib/tokens";
import { forgotPasswordSchema } from "@/lib/validation";

const FIFTEEN_MIN_MS = 15 * 60 * 1000;
const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for that email, a password reset link has been sent.";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`forgot:ip:${ip}`, {
      limit: 5,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please wait a few minutes." },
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

    const parsed = forgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Please enter a valid email",
        },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true },
    });

    // Always return generic 200 response when email doesn't exist to avoid account enumeration
    if (!user) {
      return NextResponse.json(
        {
          sent: isResendConfigured(),
          message: GENERIC_SUCCESS_MESSAGE,
        },
        { status: 200 }
      );
    }

    const onCooldown = await isWithinTokenCooldown(
      user.id,
      "password_reset",
      60
    );
    if (onCooldown) {
      return NextResponse.json(
        {
          sent: isResendConfigured(),
          message: GENERIC_SUCCESS_MESSAGE,
        },
        { status: 200 }
      );
    }

    const rawToken = await createAuthToken(user.id, "password_reset");
    const resetUrl = `${getRequestOrigin(request)}/reset-password?token=${encodeURIComponent(rawToken)}`;

    const delivery = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    return NextResponse.json(
      {
        sent: delivery.sent,
        provider: delivery.provider,
        message: delivery.fallbackUrl
          ? "Email delivery (RESEND_API_KEY) is not configured in local dev — use the one-time reset link below."
          : GENERIC_SUCCESS_MESSAGE,
        ...(delivery.fallbackUrl ? { fallbackUrl: delivery.fallbackUrl } : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/auth/forgot-password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset right now. Please try again." },
      { status: 500 }
    );
  }
}
