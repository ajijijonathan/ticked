import { redirect } from "next/navigation";
import { WorkspaceApp } from "@/components/WorkspaceApp";
import { getCurrentUser } from "@/lib/auth";
import { fetchAccessibleLists } from "@/lib/list-access";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?expired=1");
  }

  const serializedLists = await fetchAccessibleLists(user.id);

  return <WorkspaceApp user={user} initialLists={serializedLists} />;
}
