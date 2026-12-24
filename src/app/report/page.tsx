import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/auth";
import { ReportForm } from "@/components/ReportForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Submit Report",
  description:
    "Submit a geolocated community problem report across the 13 wards of Lafia LGA.",
  robots: { index: false, follow: false },
};

export default async function ReportPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/report");
  }

  return <ReportForm />;
}
