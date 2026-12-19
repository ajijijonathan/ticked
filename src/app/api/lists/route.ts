import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  fetchAccessibleLists,
  LIST_WITH_DETAILS_INCLUDE,
  serializeList,
} from "@/lib/list-access";
import { prisma } from "@/lib/prisma";
import { createListSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const lists = await fetchAccessibleLists(user.id);
    return NextResponse.json({ lists }, { status: 200 });
  } catch (error) {
    console.error("GET /api/lists error:", error);
    return NextResponse.json(
      { error: "Failed to load lists" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

    const parsed = createListSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid list data" },
        { status: 400 }
      );
    }

    const created = await prisma.list.create({
      data: {
        title: parsed.data.title,
        color: parsed.data.color,
        userId: user.id,
      },
      include: LIST_WITH_DETAILS_INCLUDE,
    });

    return NextResponse.json(
      { list: serializeList(created, user.id) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/lists error:", error);
    return NextResponse.json(
      { error: "Failed to create list" },
      { status: 500 }
    );
  }
}
