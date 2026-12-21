import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { isAdminEmail } from "@/lib/admin";
import { getAdminDashboardData } from "@/lib/admin-analytics";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin · Ticked",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdminEmail(user.email)) {
    redirect("/");
  }

  const initialData = await getAdminDashboardData();

  return <AdminDashboardClient adminUser={user} initialData={initialData} />;
}
