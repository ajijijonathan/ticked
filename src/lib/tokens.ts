import crypto from "node:crypto";
import { prisma } from "./prisma";

export type AuthTokenType = "email_verification" | "password_reset";

const TOKEN_TTL_MS: Record<AuthTokenType, number> = {
  email_verification: 1000 * 60 * 60 * 24, // 24 hours
  password_reset: 1000 * 60 * 60, // 1 hour
};

export function hashAuthToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Checks whether a token of the same type was issued for this user within `cooldownSeconds`.
 */
export async function isWithinTokenCooldown(
  userId: string,
  type: AuthTokenType,
  cooldownSeconds = 60
): Promise<boolean> {
  const cutoff = new Date(Date.now() - cooldownSeconds * 1000);
  const recent = await prisma.authToken.findFirst({
    where: {
      userId,
      type,
      createdAt: { gt: cutoff },
    },
    select: { id: true },
  });
  return Boolean(recent);
}

/**
 * Generates a single-use cryptographically random token, stores only its SHA-256 hash,
 * and invalidates any previous unused tokens of the same type for this user.
 */
export async function createAuthToken(
  userId: string,
  type: AuthTokenType
): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashAuthToken(rawToken);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS[type]);

  await prisma.$transaction([
    prisma.authToken.deleteMany({
      where: {
        userId,
        type,
        usedAt: null,
      },
    }),
    prisma.authToken.create({
      data: {
        tokenHash,
        type,
        userId,
        expiresAt,
      },
    }),
  ]);

  return rawToken;
}

/**
 * Atomically verifies and consumes a single-use token.
 * Returns the associated userId if valid, or null if invalid, expired, or already used.
 */
export async function consumeAuthToken(
  rawToken: string,
  expectedType: AuthTokenType
): Promise<{ userId: string } | null> {
  const tokenHash = hashAuthToken(rawToken);
  const now = new Date();

  const record = await prisma.authToken.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      type: true,
      userId: true,
      expiresAt: true,
      usedAt: true,
    },
  });

  if (
    !record ||
    record.type !== expectedType ||
    record.usedAt !== null ||
    record.expiresAt <= now
  ) {
    return null;
  }

  // Atomic conditional update prevents race-condition double-consumption
  const updated = await prisma.authToken.updateMany({
    where: {
      id: record.id,
      usedAt: null,
    },
    data: {
      usedAt: now,
    },
  });

  if (updated.count === 0) {
    return null;
  }

  return { userId: record.userId };
}
