import { NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/email";
import {
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_MAX_AGE_SECONDS,
  buildOAuthAuthorizeUrl,
  generateOAuthNonce,
  getOAuthConfig,
  isOAuthProvider,
  signOAuthStateToken,
} from "@/lib/oauth";
import { shouldUseSecureCookies } from "@/lib/session";

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const origin = getRequestOrigin(request);
  const url = new URL(request.url);
  const from = url.searchParams.get("from") === "signup" ? "signup" : "login";

  if (!isOAuthProvider(rawProvider)) {
    return NextResponse.redirect(
      `${origin}/${from}?oauth_error=unsupported_provider`
    );
  }

  const config = getOAuthConfig(rawProvider);
  if (!config) {
    return NextResponse.redirect(
      `${origin}/${from}?oauth_error=not_configured&provider=${rawProvider}`
    );
  }

  const state = generateOAuthNonce();
  const codeVerifier = generateOAuthNonce();
  const redirectUri = `${origin}/api/auth/oauth/${rawProvider}/callback`;

  const stateToken = await signOAuthStateToken({
    provider: rawProvider,
    state,
    codeVerifier,
    from,
  });

  const authorizeUrl = buildOAuthAuthorizeUrl({
    provider: rawProvider,
    clientId: config.clientId,
    redirectUri,
    state,
    codeVerifier,
  });

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, stateToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookies(),
    path: "/api/auth/oauth",
    maxAge: OAUTH_STATE_MAX_AGE_SECONDS,
  });

  return response;
}
