import { getCurrentUser } from "./auth";
import type { UserSummary } from "./types";

/**
 * Returns the normalized allowlist of admin emails from ADMIN_EMAILS.
 * Fail-closed: if ADMIN_EMAILS is unset or empty, no account has admin access.
 */
export function getAdminEmailSet(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? "";
  const emails = raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0 && entry.includes("@"));
  return new Set(emails);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const allowlist = getAdminEmailSet();
  if (allowlist.size === 0) return false;
  return allowlist.has(email.trim().toLowerCase());
}

/**
 * Resolves the current authenticated user only if their email is in ADMIN_EMAILS.
 */
export async function requireAdminUser(): Promise<UserSummary | null> {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) {
    return null;
  }
  return user;
}
