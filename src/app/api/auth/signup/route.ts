import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { attachSessionCookie, hashPassword } from "@/lib/auth";
import { getRequestOrigin, sendVerificationEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { createAuthToken } from "@/lib/tokens";
import { signupSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { email, password, name } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const created = await prisma.user.create({
      data: {
        email,
        name: name ?? null,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        name: true,
        emailVerifiedAt: true,
      },
    });

    // Generate email verification token & dispatch email (never block signup if email delivery hiccups)
    let verificationSent = false;
    let verificationFallbackUrl: string | undefined;
    try {
      const rawToken = await createAuthToken(created.id, "email_verification");
      const verifyUrl = `${getRequestOrigin(request)}/verify-email?token=${encodeURIComponent(rawToken)}`;
      const delivery = await sendVerificationEmail({
        to: created.email,
        name: created.name,
        verifyUrl,
      });
      verificationSent = delivery.sent;
      verificationFallbackUrl = delivery.fallbackUrl;
    } catch (emailError) {
      console.error("Failed to dispatch signup verification email:", emailError);
    }

    const user = {
      id: created.id,
      email: created.email,
      name: created.name,
      emailVerified: Boolean(created.emailVerifiedAt),
      hasPassword: true,
      linkedProviders: [] as Array<"google" | "facebook">,
    };

    const response = NextResponse.json(
      {
        user,
        verificationSent,
        ...(verificationFallbackUrl ? { verificationFallbackUrl } : {}),
      },
      { status: 201 }
    );
    await attachSessionCookie(response, user);
    return response;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
