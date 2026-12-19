import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";

export type OAuthProvider = "google" | "facebook";

export interface OAuthProviderConfig {
  clientId: string;
  clientSecret: string;
}

export interface OAuthStatePayload {
  provider: OAuthProvider;
  state: string;
  codeVerifier: string;
  from: "login" | "signup";
}

export interface OAuthUserProfile {
  providerAccountId: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

export const OAUTH_STATE_COOKIE_NAME = "ticked_oauth_state";
export const OAUTH_STATE_MAX_AGE_SECONDS = 60 * 10; // 10 minutes

export function isOAuthProvider(value: string): value is OAuthProvider {
  // Currently locked to Google-only to minimize unused OAuth attack surface
  return value === "google";
}

export function getOAuthProviderLabel(provider: OAuthProvider): string {
  return provider === "google" ? "Google" : "Facebook";
}

export function getOAuthConfig(
  provider: OAuthProvider
): OAuthProviderConfig | null {
  if (provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) return null;
    return { clientId, clientSecret };
  }

  const clientId = process.env.FACEBOOK_CLIENT_ID?.trim();
  const clientSecret = process.env.FACEBOOK_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function getEnabledOAuthProviders(): Record<OAuthProvider, boolean> {
  return {
    google: Boolean(getOAuthConfig("google")),
    facebook: false,
  };
}

function getOAuthStateSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET environment variable must be set and at least 32 characters long."
    );
  }
  return new TextEncoder().encode(`oauth-state:${secret}`);
}

export function generateOAuthNonce(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function createPkceChallenge(codeVerifier: string): string {
  return crypto.createHash("sha256").update(codeVerifier).digest("base64url");
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function signOAuthStateToken(
  payload: OAuthStatePayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${OAUTH_STATE_MAX_AGE_SECONDS}s`)
    .sign(getOAuthStateSecret());
}

export async function verifyOAuthStateToken(
  token: string | undefined
): Promise<OAuthStatePayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getOAuthStateSecret(), {
      algorithms: ["HS256"],
    });
    if (
      (payload.provider !== "google" && payload.provider !== "facebook") ||
      typeof payload.state !== "string" ||
      typeof payload.codeVerifier !== "string" ||
      (payload.from !== "login" && payload.from !== "signup")
    ) {
      return null;
    }
    return {
      provider: payload.provider,
      state: payload.state,
      codeVerifier: payload.codeVerifier,
      from: payload.from,
    };
  } catch {
    return null;
  }
}

export function buildOAuthAuthorizeUrl(params: {
  provider: OAuthProvider;
  clientId: string;
  redirectUri: string;
  state: string;
  codeVerifier: string;
}): string {
  const { provider, clientId, redirectUri, state, codeVerifier } = params;

  if (provider === "google") {
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("code_challenge", createPkceChallenge(codeVerifier));
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("prompt", "select_account");
    return url.toString();
  }

  const url = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "email,public_profile");
  url.searchParams.set("state", state);
  return url.toString();
}

export async function exchangeOAuthCodeForProfile(params: {
  provider: OAuthProvider;
  code: string;
  redirectUri: string;
  codeVerifier: string;
  config: OAuthProviderConfig;
}): Promise<OAuthUserProfile> {
  const { provider, code, redirectUri, codeVerifier, config } = params;

  if (provider === "google") {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text().catch(() => "");
      console.error("Google token exchange failed:", tokenRes.status, errBody);
      throw new Error("Google token exchange failed");
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      throw new Error("Google access token missing");
    }

    const profileRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    if (!profileRes.ok) {
      const errBody = await profileRes.text().catch(() => "");
      console.error("Google userinfo failed:", profileRes.status, errBody);
      throw new Error("Google profile lookup failed");
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!profile.sub) {
      throw new Error("Google account ID missing");
    }

    return {
      providerAccountId: profile.sub,
      email: profile.email ? profile.email.trim().toLowerCase() : null,
      emailVerified: Boolean(profile.email_verified),
      name: profile.name ? profile.name.trim().slice(0, 80) : null,
    };
  }

  // Facebook Graph API v21.0
  const tokenUrl = new URL(
    "https://graph.facebook.com/v21.0/oauth/access_token"
  );
  tokenUrl.searchParams.set("client_id", config.clientId);
  tokenUrl.searchParams.set("client_secret", config.clientSecret);
  tokenUrl.searchParams.set("redirect_uri", redirectUri);
  tokenUrl.searchParams.set("code", code);

  const tokenRes = await fetch(tokenUrl.toString(), { method: "GET" });
  if (!tokenRes.ok) {
    const errBody = await tokenRes.text().catch(() => "");
    console.error("Facebook token exchange failed:", tokenRes.status, errBody);
    throw new Error("Facebook token exchange failed");
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    throw new Error("Facebook access token missing");
  }

  const profileRes = await fetch(
    "https://graph.facebook.com/v21.0/me?fields=id,name,email",
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    }
  );

  if (!profileRes.ok) {
    const errBody = await profileRes.text().catch(() => "");
    console.error("Facebook profile lookup failed:", profileRes.status, errBody);
    throw new Error("Facebook profile lookup failed");
  }

  const profile = (await profileRes.json()) as {
    id?: string;
    name?: string;
    email?: string;
  };

  if (!profile.id) {
    throw new Error("Facebook account ID missing");
  }

  return {
    providerAccountId: profile.id,
    email: profile.email ? profile.email.trim().toLowerCase() : null,
    emailVerified: Boolean(profile.email),
    name: profile.name ? profile.name.trim().slice(0, 80) : null,
  };
}
