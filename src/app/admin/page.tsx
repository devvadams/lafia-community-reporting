import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { AdminDashboard } from "@/components/AdminDashboard";
import { AccessDeniedView } from "@/components/AccessDeniedView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Administrator Dashboard",
  description:
    "Review submitted community reports, flag duplicates, update statuses, and export PDF or Excel lists.",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/admin");
  }
  if (!isAdminRole(user)) {
    return <AccessDeniedView />;
  }

  return <AdminDashboard />;
}
