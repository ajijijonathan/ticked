import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  clearSessionCookie,
  getCurrentUser,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteAccountSchema, updateAccountSchema } from "@/lib/validation";

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = updateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid account update" },
        { status: 400 }
      );
    }

    const updateData: {
      name?: string | null;
      passwordHash?: string;
      sessionVersion?: { increment: number };
    } = {};

    if (parsed.data.name !== undefined) {
      updateData.name =
        parsed.data.name && parsed.data.name.length > 0
          ? parsed.data.name
          : null;
    }

    let passwordUpdated = false;
    if (parsed.data.newPassword !== undefined) {
      const record = await prisma.user.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });

      if (record?.passwordHash) {
        if (!parsed.data.currentPassword) {
          return NextResponse.json(
            { error: "Current password is required to set a new password" },
            { status: 400 }
          );
        }

        const valid = await verifyPassword(
          parsed.data.currentPassword,
          record.passwordHash
        );
        if (!valid) {
          return NextResponse.json(
            { error: "Current password is incorrect" },
            { status: 401 }
          );
        }
      }

      updateData.passwordHash = await hashPassword(parsed.data.newPassword);
      updateData.sessionVersion = { increment: 1 };
      passwordUpdated = true;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        emailVerifiedAt: true,
        sessionVersion: true,
        oauthAccounts: { select: { provider: true } },
      },
    });

    const response = NextResponse.json(
      {
        user: {
          id: updated.id,
          email: updated.email,
          name: updated.name,
          emailVerified: Boolean(updated.emailVerifiedAt),
          hasPassword: Boolean(updated.passwordHash),
          linkedProviders: updated.oauthAccounts
            .map((a) => a.provider)
            .filter(
              (p): p is "google" | "facebook" =>
                p === "google" || p === "facebook"
            ),
        },
      },
      { status: 200 }
    );

    // Re-issue the current browser's cookie with the incremented sessionVersion
    // so this browser stays signed in while all other sessions are invalidated.
    if (passwordUpdated) {
      await attachSessionCookie(response, {
        id: updated.id,
        email: updated.email,
        sessionVersion: updated.sessionVersion,
      });
    }

    return response;
  } catch (error) {
    console.error("PATCH /api/account error:", error);
    return NextResponse.json(
      { error: "Failed to update account settings" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload" },
        { status: 400 }
      );
    }

    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Confirmation is required to delete your account",
        },
        { status: 400 }
      );
    }

    const record = await prisma.user.findUnique({
      where: { id: user.id },
      select: { passwordHash: true, email: true },
    });

    if (record?.passwordHash) {
      if (!parsed.data.password) {
        return NextResponse.json(
          { error: "Password is required to delete your account." },
          { status: 400 }
        );
      }
      const valid = await verifyPassword(
        parsed.data.password,
        record.passwordHash
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Incorrect password. Account was not deleted." },
          { status: 401 }
        );
      }
    } else if (
      !parsed.data.confirmEmail ||
      parsed.data.confirmEmail !== record?.email.toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Email did not match your account. Account was not deleted." },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id: user.id } });

    const response = NextResponse.json({ deleted: true }, { status: 200 });
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("DELETE /api/account error:", error);
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}
