import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { AdminMapView } from "@/components/AdminMapView";
import { AccessDeniedView } from "@/components/AccessDeniedView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hotspot Map",
  description:
    "Interactive Leaflet map and descriptive density heatmap of accepted reports in Lafia LGA.",
  robots: { index: false, follow: false },
};

export default async function AdminMapPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/admin/map");
  }
  if (!isAdminRole(user)) {
    return <AccessDeniedView />;
  }

  return <AdminMapView />;
}
