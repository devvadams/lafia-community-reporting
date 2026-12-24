import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { AuthForm } from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign In or Register",
  description:
    "Sign in or create a resident account to submit and track community reports in Lafia LGA.",
};

export default async function AuthPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect(isAdminRole(user) ? "/admin" : "/report");
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#64748B]">
          Loading sign-in form...
        </div>
      }
    >
      <AuthForm />
    </Suspense>
  );
}
