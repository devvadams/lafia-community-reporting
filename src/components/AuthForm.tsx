"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Eye, EyeOff, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "./AuthProvider";
import { PageMotion, SNAPPY_TAP } from "./BrandAndMotion";
import { OtpVerificationDialog } from "./OtpVerificationDialog";

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab");
  const initialTab: "login" | "register" | "forgot" =
    rawTab === "register"
      ? "register"
      : rawTab === "forgot"
        ? "forgot"
        : "login";
  const nextPath = searchParams.get("next");
  const callbackError = searchParams.get("error");

  const { setUser, mode } = useAuth();
  const [tab, setTab] = useState<"login" | "register" | "forgot">(initialTab);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsResend, setNeedsResend] = useState(false);
  const [error, setError] = useState<string | null>(callbackError);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const [demoOpen, setDemoOpen] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const sendOtpCode = async (targetEmail: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/auth/resend-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send 6-digit code.");
        toast.error(data.error ?? "Could not send 6-digit code.");
        return false;
      }
      toast.success("6-digit verification code sent.");
      return true;
    } catch {
      setError("Network error while requesting verification code.");
      return false;
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) {
      setError("Enter your email address first so we can send the 6-digit code.");
      return;
    }
    setResending(true);
    setError(null);
    try {
      const ok = await sendOtpCode(email.trim());
      if (ok) {
        setOtpEmail(email.trim().toLowerCase());
        setOtpDialogOpen(true);
      }
    } finally {
      setResending(false);
    }
  };

  const handleOtpVerified = (verifiedUser: {
    id: string;
    email: string;
    displayName: string;
    role: "resident" | "admin" | "system_admin";
    createdAt: string;
  }) => {
    setOtpDialogOpen(false);
    setUser(verifiedUser);
    toast.success(`Email verified. Welcome, ${verifiedUser.displayName}.`);

    const isAdmin =
      verifiedUser.role === "admin" || verifiedUser.role === "system_admin";
    const safeNext =
      nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : isAdmin
          ? "/admin"
          : "/report";

    router.push(safeNext);
    router.refresh();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmationNotice(null);
    setSubmitting(true);

    try {
      if (tab === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Could not send password reset email.");
          toast.error(data.error ?? "Password reset request failed.");
          return;
        }
        setConfirmationNotice(
          data.message ??
            "If an account exists for that email address, a password reset link has been sent."
        );
        toast.success("Password reset email requested.");
        return;
      }

      const endpoint =
        tab === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        tab === "register"
          ? { displayName, email, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        if (tab === "register" && (res.status === 409 || data.alreadyExists)) {
          const msg =
            data.error ??
            "An account with this email address already exists. Please sign in instead.";
          setTab("login");
          setPassword("");
          setError(null);
          setConfirmationNotice(msg);
          toast.info("Account already exists — redirected to Sign in.");
          setTimeout(() => passwordInputRef.current?.focus(), 60);
          return;
        }
        if (data.needsConfirmation) {
          setNeedsResend(true);
        }
        setError(data.error ?? "Authentication failed. Please check your details.");
        toast.error(data.error ?? "Authentication failed.");
        return;
      }

      if (data.requiresEmailConfirmation) {
        setNeedsResend(true);
        setOtpEmail(email.trim().toLowerCase());
        setOtpDialogOpen(true);
        setConfirmationNotice(
          `Approved — a 6-digit verification code was sent to ${email}. Enter it to finish signing in.`
        );
        toast.success("6-digit verification code sent.");
        setTab("login");
        return;
      }

      if (data.user) {
        setUser(data.user);
        toast.success(
          tab === "register"
            ? "Account created. Welcome to Lafia Civic Report."
            : `Welcome back, ${data.user.displayName}.`
        );

        const isAdmin =
          data.user.role === "admin" || data.user.role === "system_admin";
        const safeNext =
          nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
            ? nextPath
            : isAdmin
              ? "/admin"
              : "/report";

        router.push(safeNext);
        router.refresh();
      }
    } catch {
      setError("Network error. Check your connection and try again.");
      toast.error("Network error occurred.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: "resident" | "admin") => {
    setTab("login");
    setError(null);
    if (role === "admin") {
      setEmail("admin@lafia-demo.local");
      setPassword("AdminLafia2026!");
    } else {
      setEmail("resident@lafia-demo.local");
      setPassword("ResidentLafia2026!");
    }
    toast.info(
      role === "admin"
        ? "Filled administrator demo credentials."
        : "Filled resident demo credentials."
    );
  };

  return (
    <PageMotion className="mx-auto max-w-md px-4 py-12 sm:py-20">
      <OtpVerificationDialog
        open={otpDialogOpen}
        email={otpEmail || email.trim().toLowerCase()}
        onClose={() => setOtpDialogOpen(false)}
        onVerified={handleOtpVerified}
        onResend={() => sendOtpCode(otpEmail || email.trim().toLowerCase())}
      />
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
          {tab === "login"
            ? "Sign in to continue"
            : tab === "register"
              ? "Create your account"
              : "Reset your password"}
        </h1>
        <p className="mt-2 text-sm text-[#475569]">
          {tab === "login"
            ? "Access your submitted reports or administrative workspace."
            : tab === "register"
              ? "Register with your email address to submit and track reports."
              : "Enter your account email and we will send a password reset link."}
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
        {/* Clean segmented tab toggle */}
        {tab !== "forgot" && (
          <div
            className="mb-6 grid grid-cols-2 rounded-xl bg-[#F6F8FB] p-1"
            role="tablist"
            aria-label="Authentication mode"
          >
            {(["login", "register"] as const).map((item) => {
              const active = tab === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTab(item);
                    setError(null);
                    setConfirmationNotice(null);
                    setNeedsResend(false);
                  }}
                  className="relative rounded-lg py-2.5 text-sm font-medium transition-colors"
                >
                  {active && (
                    <motion.span
                      layoutId="auth-tab-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-white border border-[#E2E8F0]"
                    />
                  )}
                  <span
                    className={
                      active ? "relative text-black" : "relative text-[#64748B]"
                    }
                  >
                    {item === "login" ? "Sign in" : "Register"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence initial={false}>
            {tab === "register" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pb-1">
                  <label
                    htmlFor="displayName"
                    className="mb-1.5 block text-sm font-medium text-black"
                  >
                    Full name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    required={tab === "register"}
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Ibrahim Musa"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-black placeholder:text-[#94A3B8] transition-colors focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-sm font-medium text-black"
            >
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-black placeholder:text-[#94A3B8] transition-colors focus:border-[#2391FF] focus:outline-none"
            />
          </div>

          {tab !== "forgot" && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-black"
                >
                  Password
                </label>
                {tab === "login" && mode === "supabase" && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("forgot");
                      setError(null);
                      setConfirmationNotice(null);
                    }}
                    className="text-xs font-medium text-[#2391FF] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  ref={passwordInputRef}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={tab === "register" ? 8 : 1}
                  autoComplete={
                    tab === "register" ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    tab === "register" ? "Minimum 8 characters" : "Enter password"
                  }
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 pr-11 text-sm text-black placeholder:text-[#94A3B8] transition-colors focus:border-[#2391FF] focus:outline-none"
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
          )}

          {confirmationNotice && (
            <div
              role="status"
              className="rounded-xl border border-[#93C5FD] bg-[#EBF5FF] px-4 py-3 text-xs font-medium text-[#0F6FE0]"
            >
              {confirmationNotice}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#FCA5A5] bg-[#FDECEC] px-4 py-3 text-xs font-medium text-[#E00000]"
            >
              {error}
            </div>
          )}

          {needsResend && tab === "login" && mode === "supabase" && (
            <button
              type="button"
              disabled={resending}
              onClick={handleResendConfirmation}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] px-4 py-2.5 text-xs font-medium text-[#0F6FE0] transition-colors hover:border-[#2391FF] disabled:opacity-60"
            >
              {resending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Enter / resend 6-digit OTP code
            </button>
          )}

          <motion.button
            type="submit"
            whileTap={SNAPPY_TAP}
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2391FF] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1A7FE6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {tab === "login"
              ? "Sign in"
              : tab === "register"
                ? "Create account"
                : "Send reset link"}
          </motion.button>

          {tab === "forgot" && (
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError(null);
                setConfirmationNotice(null);
              }}
              className="w-full pt-1 text-center text-xs font-medium text-[#475569] hover:text-black"
            >
              Back to sign in
            </button>
          )}
        </form>

        <p className="mt-5 text-center text-xs leading-relaxed text-[#64748B]">
          Self-registered accounts are assigned the resident role. Administrator
          privileges are managed strictly on the server.
        </p>

        {/* Discreet local prototype test helper */}
        {mode === "local" && (
          <div className="mt-6 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setDemoOpen((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-medium text-[#475569] hover:text-black"
            >
              <span>Local prototype demo accounts</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  demoOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            <AnimatePresence>
              {demoOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-3 space-y-2 rounded-xl bg-[#F6F8FB] p-3 text-xs">
                    <p className="text-[#64748B]">
                      Supabase credentials are not set, so the app is running in
                      persistent local prototype mode.
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => fillDemo("resident")}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-medium text-black transition-colors hover:border-[#2391FF]"
                      >
                        Use Resident
                      </button>
                      <button
                        type="button"
                        onClick={() => fillDemo("admin")}
                        className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 font-medium text-black transition-colors hover:border-[#2391FF]"
                      >
                        Use Admin
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </PageMotion>
  );
}
