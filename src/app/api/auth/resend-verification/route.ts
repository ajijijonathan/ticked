import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getRequestOrigin, sendVerificationEmail } from "@/lib/email";
import { createAuthToken, isWithinTokenCooldown } from "@/lib/tokens";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    if (user.emailVerified) {
      return NextResponse.json(
        { alreadyVerified: true, message: "Your email is already verified." },
        { status: 200 }
      );
    }

    const onCooldown = await isWithinTokenCooldown(
      user.id,
      "email_verification",
      60
    );
    if (onCooldown) {
      return NextResponse.json(
        {
          error:
            "A verification link was just sent. Please wait a minute before requesting another.",
        },
        { status: 429 }
      );
    }

    const rawToken = await createAuthToken(user.id, "email_verification");
    const verifyUrl = `${getRequestOrigin(request)}/verify-email?token=${encodeURIComponent(rawToken)}`;

    const delivery = await sendVerificationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
    });

    if (!delivery.sent && !delivery.fallbackUrl) {
      return NextResponse.json(
        {
          error:
            "Email delivery is temporarily unavailable. Please try again later.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        sent: delivery.sent,
        provider: delivery.provider,
        message: delivery.sent
          ? `Verification email sent to ${user.email}.`
          : "Email provider not configured in local dev — use the instant verification link below.",
        ...(delivery.fallbackUrl ? { fallbackUrl: delivery.fallbackUrl } : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("POST /api/auth/resend-verification error:", error);
    return NextResponse.json(
      { error: "Could not send verification email right now. Please try again." },
      { status: 500 }
    );
  }
}
