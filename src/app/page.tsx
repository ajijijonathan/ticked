import { redirect } from "next/navigation";
import { WorkspaceApp } from "@/components/WorkspaceApp";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ListWithItemsDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?expired=1");
  }

  const lists = await prisma.list.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: {
      items: {
        where: { userId: user.id },
        orderBy: [{ isDone: "asc" }, { createdAt: "desc" }],
      },
    },
  });

  const serializedLists: ListWithItemsDTO[] = lists.map((list) => ({
    id: list.id,
    title: list.title,
    color: list.color,
    createdAt: list.createdAt.toISOString(),
    updatedAt: list.updatedAt.toISOString(),
    items: list.items.map((item) => ({
      id: item.id,
      title: item.title,
      notes: item.notes,
      isDone: item.isDone,
      dueDate: item.dueDate ? item.dueDate.toISOString() : null,
      listId: item.listId,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    })),
  }));

  return <WorkspaceApp user={user} initialLists={serializedLists} />;
}
