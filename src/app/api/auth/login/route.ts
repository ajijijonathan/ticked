import { NextResponse } from "next/server";
import { isAdminEmail } from "@/lib/admin";
import { attachSessionCookie, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

const FIFTEEN_MIN_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, {
      limit: 30,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait a few minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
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

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    const pairLimit = checkRateLimit(`login:pair:${ip}:${email}`, {
      limit: 10,
      windowMs: FIFTEEN_MIN_MS,
    });
    if (!pairLimit.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts for this account. Please try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(pairLimit.retryAfterSeconds) },
        }
      );
    }

    const userRecord = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        emailVerifiedAt: true,
        sessionVersion: true,
        oauthAccounts: {
          select: { provider: true },
        },
      },
    });

    const isValid = await verifyPassword(password, userRecord?.passwordHash);
    if (!userRecord || !isValid) {
      // Uniform error message avoids revealing whether an email is registered or OAuth-only
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const now = new Date();
    void prisma.user
      .update({
        where: { id: userRecord.id },
        data: { lastLoginAt: now, lastActiveAt: now },
      })
      .catch(() => {
        // Non-fatal login timestamp update
      });

    const user = {
      id: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
      emailVerified: Boolean(userRecord.emailVerifiedAt),
      hasPassword: Boolean(userRecord.passwordHash),
      linkedProviders: userRecord.oauthAccounts
        .map((a) => a.provider)
        .filter((p): p is "google" | "facebook" => p === "google" || p === "facebook"),
      isAdmin: isAdminEmail(userRecord.email),
    };

    const response = NextResponse.json({ user }, { status: 200 });
    await attachSessionCookie(response, {
      id: userRecord.id,
      email: userRecord.email,
      sessionVersion: userRecord.sessionVersion,
    });
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
