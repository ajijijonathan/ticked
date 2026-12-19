import { NextResponse } from "next/server";
import { attachSessionCookie, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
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

    const userRecord = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        emailVerifiedAt: true,
        oauthAccounts: {
          select: { provider: true },
        },
      },
    });

    const isValid = await verifyPassword(password, userRecord?.passwordHash);
    if (!userRecord || !isValid) {
      if (userRecord && !userRecord.passwordHash && userRecord.oauthAccounts.length > 0) {
        const providerNames = userRecord.oauthAccounts
          .map((a) => (a.provider === "google" ? "Google" : a.provider === "facebook" ? "Facebook" : a.provider))
          .join(" or ");
        return NextResponse.json(
          {
            error: `This account uses ${providerNames} sign-in. Continue with ${providerNames}, or use Forgot Password to set a password.`,
          },
          { status: 401 }
        );
      }
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const user = {
      id: userRecord.id,
      email: userRecord.email,
      name: userRecord.name,
      emailVerified: Boolean(userRecord.emailVerifiedAt),
      hasPassword: Boolean(userRecord.passwordHash),
      linkedProviders: userRecord.oauthAccounts
        .map((a) => a.provider)
        .filter((p): p is "google" | "facebook" => p === "google" || p === "facebook"),
    };

    const response = NextResponse.json({ user }, { status: 200 });
    await attachSessionCookie(response, user);
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
