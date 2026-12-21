import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  shouldUseSecureCookies,
  verifySessionToken,
} from "./lib/session";

const AUTH_PAGES = ["/login", "/signup"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  const isAuthPage = AUTH_PAGES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isProtectedApi =
    pathname.startsWith("/api/lists") ||
    pathname.startsWith("/api/items") ||
    pathname.startsWith("/api/subtasks") ||
    pathname.startsWith("/api/account") ||
    pathname.startsWith("/api/export") ||
    pathname.startsWith("/api/admin") ||
    pathname.startsWith("/api/auth/resend-verification");
  const isProtectedPage =
    pathname === "/" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  // If redirected here because a signed cookie's user no longer exists in DB,
  // allow /login to render and clear the stale cookie instead of redirect-looping.
  if (isAuthPage && request.nextUrl.searchParams.get("expired") === "1") {
    const response = NextResponse.next();
    if (token) {
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: shouldUseSecureCookies(),
        path: "/",
        maxAge: 0,
      });
    }
    return response;
  }

  // Redirect authenticated users away from login/signup straight to workspace
  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Block unauthenticated access to protected API routes
  if (isProtectedApi && !session) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  // Redirect unauthenticated users from protected pages to /login
  if (isProtectedPage && !session) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/admin",
    "/admin/:path*",
    "/login",
    "/signup",
    "/api/lists/:path*",
    "/api/items/:path*",
    "/api/subtasks/:path*",
    "/api/account/:path*",
    "/api/export/:path*",
    "/api/admin/:path*",
    "/api/auth/resend-verification",
  ],
};
