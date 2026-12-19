import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeAuthToken } from "@/lib/tokens";
import { verifyEmailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = verifyEmailSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid verification token",
        },
        { status: 400 }
      );
    }

    const consumed = await consumeAuthToken(
      parsed.data.token,
      "email_verification"
    );

    if (!consumed) {
      return NextResponse.json(
        {
          error:
            "This verification link is invalid or has expired. Please request a new link from your workspace.",
        },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: consumed.userId },
      data: { emailVerifiedAt: new Date() },
    });

    return NextResponse.json({ verified: true }, { status: 200 });
  } catch (error) {
    console.error("POST /api/auth/verify-email error:", error);
    return NextResponse.json(
      { error: "Unable to verify your email right now. Please try again." },
      { status: 500 }
    );
  }
}
