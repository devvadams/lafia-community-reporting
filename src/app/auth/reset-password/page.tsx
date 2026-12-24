import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/server/auth";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your Lafia Civic Report account.",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  return <ResetPasswordForm hasSession={Boolean(user)} />;
}
