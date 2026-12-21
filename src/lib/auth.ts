import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isAdminEmail } from "./admin";
import { prisma } from "./prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  shouldUseSecureCookies,
  signSessionToken,
  verifySessionToken,
} from "./session";
import type { UserSummary } from "./types";

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy hash used to prevent user-enumeration timing leaks on login
const DUMMY_HASH =
  "$2a$12$C6UzMDM.H6dfI/f/IKcEeO4V3o9r8q5J8Q2a8g6wQ9G4k1l2m3n4u";

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string | null | undefined
): Promise<boolean> {
  if (!passwordHash) {
    await bcrypt.compare(plainPassword, DUMMY_HASH);
    return false;
  }
  return bcrypt.compare(plainPassword, passwordHash);
}

export async function attachSessionCookie(
  response: NextResponse,
  user: { id: string; email: string; sessionVersion?: number }
): Promise<void> {
  const token = await signSessionToken({
    userId: user.id,
    email: user.email,
    sessionVersion: user.sessionVersion ?? 1,
  });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookies(),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookies(),
    path: "/",
    maxAge: 0,
  });
}

/**
 * Resolves the currently authenticated user from the signed HttpOnly session cookie
 * AND verifies the user still exists in the database.
 */
export async function getCurrentUser(): Promise<UserSummary | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      emailVerifiedAt: true,
      sessionVersion: true,
      lastActiveAt: true,
      oauthAccounts: {
        select: { provider: true },
      },
    },
  });

  if (!user || user.sessionVersion !== session.sessionVersion) return null;

  // Throttled activity heartbeat (at most once every 5 minutes per user)
  const FIVE_MIN_MS = 5 * 60 * 1000;
  const now = new Date();
  if (
    !user.lastActiveAt ||
    now.getTime() - user.lastActiveAt.getTime() >= FIVE_MIN_MS
  ) {
    void prisma.user
      .update({
        where: { id: user.id },
        data: { lastActiveAt: now },
      })
      .catch(() => {
        // Non-fatal telemetry update
      });
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: Boolean(user.emailVerifiedAt),
    hasPassword: Boolean(user.passwordHash),
    linkedProviders: user.oauthAccounts
      .map((a) => a.provider)
      .filter((p): p is "google" | "facebook" => p === "google" || p === "facebook"),
    isAdmin: isAdminEmail(user.email),
  };
}
