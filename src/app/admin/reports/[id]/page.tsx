import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { AdminReportDetailView } from "@/components/AdminReportDetailView";
import { AccessDeniedView } from "@/components/AccessDeniedView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report Review Detail",
  description:
    "Inspect report details, duplicate flags, review decision, and operational status history.",
  robots: { index: false, follow: false },
};

export default async function AdminReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/admin");
  }
  if (!isAdminRole(user)) {
    return <AccessDeniedView />;
  }

  const { id } = await params;
  return <AdminReportDetailView reportId={id} />;
}
