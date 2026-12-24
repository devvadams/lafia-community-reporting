import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/auth";
import { MyReportsList } from "@/components/MyReportsList";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Reports",
  description:
    "Track the review decision and operational status of your submitted Lafia community reports.",
  robots: { index: false, follow: false },
};

export default async function MyReportsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/my-reports");
  }

  return <MyReportsList />;
}
