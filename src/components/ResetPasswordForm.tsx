"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Eye, EyeOff, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { PageMotion } from "./BrandAndMotion";

export function ResetPasswordForm({ hasSession }: { hasSession: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not update password.");
        toast.error(data.error ?? "Password update failed.");
        return;
      }

      setDone(true);
      toast.success("Your password has been updated.");
      setTimeout(() => {
        router.push("/report");
        router.refresh();
      }, 1200);
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!hasSession) {
    return (
      <PageMotion className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center sm:p-8">
          <h1 className="text-xl font-semibold text-black">
            Reset link expired or missing
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Open the password reset link from your email again, or request a new
            one from the sign-in screen.
          </p>
          <Link
            href="/auth?tab=forgot"
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857]"
          >
            Request a new reset link
          </Link>
        </div>
      </PageMotion>
    );
  }

  if (done) {
    return (
      <PageMotion className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-black">
            Password updated
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Redirecting you to your reporting workspace...
          </p>
        </div>
      </PageMotion>
    );
  }

  return (
    <PageMotion className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
          Set a new password
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          Choose a strong password (minimum 8 characters) for your account.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="mb-1.5 block text-sm font-medium text-black"
            >
              New password
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#059669] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-black"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1.5 block text-sm font-medium text-black"
            >
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#0F172A] placeholder:text-slate-400 transition-colors focus:border-[#059669] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-[#BE123C] dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#059669] dark:hover:bg-[#047857]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Update password
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/auth"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-black"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
        </div>
      </div>
    </PageMotion>
  );
}
