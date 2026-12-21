import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { attachSessionCookie } from "@/lib/auth";
import { getRequestOrigin } from "@/lib/email";
import {
  OAUTH_STATE_COOKIE_NAME,
  exchangeOAuthCodeForProfile,
  getOAuthConfig,
  isOAuthProvider,
  timingSafeEqualStrings,
  verifyOAuthStateToken,
} from "@/lib/oauth";
import { prisma } from "@/lib/prisma";
import { shouldUseSecureCookies } from "@/lib/session";

function clearOAuthStateCookie(response: NextResponse): void {
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookies(),
    path: "/api/auth/oauth",
    maxAge: 0,
  });
}

function redirectWithError(
  origin: string,
  from: "login" | "signup",
  errorCode: string,
  provider?: string
): NextResponse {
  const params = new URLSearchParams({ oauth_error: errorCode });
  if (provider) params.set("provider", provider);
  const response = NextResponse.redirect(`${origin}/${from}?${params.toString()}`);
  clearOAuthStateCookie(response);
  return response;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const origin = getRequestOrigin(request);

  if (!isOAuthProvider(rawProvider)) {
    return redirectWithError(origin, "login", "unsupported_provider");
  }

  const cookieStore = await cookies();
  const stateCookie = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;
  const savedState = await verifyOAuthStateToken(stateCookie);
  const from = savedState?.from ?? "login";

  const reqUrl = new URL(request.url);
  const providerError = reqUrl.searchParams.get("error");
  if (providerError) {
    const code =
      providerError === "access_denied" ? "cancelled" : "provider_error";
    return redirectWithError(origin, from, code, rawProvider);
  }

  const code = reqUrl.searchParams.get("code");
  const returnedState = reqUrl.searchParams.get("state");

  if (
    !savedState ||
    savedState.provider !== rawProvider ||
    !code ||
    !returnedState ||
    !timingSafeEqualStrings(savedState.state, returnedState)
  ) {
    return redirectWithError(origin, from, "invalid_state", rawProvider);
  }

  const config = getOAuthConfig(rawProvider);
  if (!config) {
    return redirectWithError(origin, from, "not_configured", rawProvider);
  }

  try {
    const redirectUri = `${origin}/api/auth/oauth/${rawProvider}/callback`;
    const profile = await exchangeOAuthCodeForProfile({
      provider: rawProvider,
      code,
      redirectUri,
      codeVerifier: savedState.codeVerifier,
      config,
    });

    // 1. Check if this social account is already linked to a Ticked user
    const linked = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider: rawProvider,
          providerAccountId: profile.providerAccountId,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            emailVerifiedAt: true,
            sessionVersion: true,
          },
        },
      },
    });

    let authenticatedUser: {
      id: string;
      email: string;
      sessionVersion: number;
    } | null = null;
    let isNewUser = false;

    const now = new Date();

    if (linked) {
      await prisma.user.update({
        where: { id: linked.user.id },
        data: { lastLoginAt: now, lastActiveAt: now },
      });

      authenticatedUser = {
        id: linked.user.id,
        email: linked.user.email,
        sessionVersion: linked.user.sessionVersion,
      };
    } else {
      if (!profile.email) {
        return redirectWithError(origin, from, "no_email", rawProvider);
      }

      if (rawProvider === "google" && !profile.emailVerified) {
        return redirectWithError(origin, from, "unverified_email", rawProvider);
      }

      // 2. Link to existing account with matching email, or create a brand-new verified account
      const existingUser = await prisma.user.findUnique({
        where: { email: profile.email },
        select: {
          id: true,
          email: true,
          name: true,
          emailVerifiedAt: true,
          sessionVersion: true,
        },
      });

      if (existingUser) {
        await prisma.$transaction(async (tx) => {
          await tx.oAuthAccount.create({
            data: {
              provider: rawProvider,
              providerAccountId: profile.providerAccountId,
              userId: existingUser.id,
            },
          });

          const updates: {
            emailVerifiedAt?: Date;
            name?: string;
            lastLoginAt: Date;
            lastActiveAt: Date;
          } = {
            lastLoginAt: now,
            lastActiveAt: now,
          };
          if (!existingUser.emailVerifiedAt && profile.emailVerified) {
            updates.emailVerifiedAt = now;
          }
          if (!existingUser.name && profile.name) {
            updates.name = profile.name;
          }
          await tx.user.update({
            where: { id: existingUser.id },
            data: updates,
          });
        });

        authenticatedUser = {
          id: existingUser.id,
          email: existingUser.email,
          sessionVersion: existingUser.sessionVersion,
        };
      } else {
        const created = await prisma.user.create({
          data: {
            email: profile.email,
            name: profile.name,
            passwordHash: null,
            emailVerifiedAt: profile.emailVerified ? now : null,
            lastLoginAt: now,
            lastActiveAt: now,
            oauthAccounts: {
              create: {
                provider: rawProvider,
                providerAccountId: profile.providerAccountId,
              },
            },
          },
          select: {
            id: true,
            email: true,
            sessionVersion: true,
          },
        });

        authenticatedUser = created;
        isNewUser = true;
      }
    }

    const response = NextResponse.redirect(
      isNewUser ? `${origin}/?welcome=1` : `${origin}/`
    );
    clearOAuthStateCookie(response);
    await attachSessionCookie(response, authenticatedUser);
    return response;
  } catch (error) {
    console.error(`OAuth callback error (${rawProvider}):`, error);
    return redirectWithError(origin, from, "oauth_failed", rawProvider);
  }
}
