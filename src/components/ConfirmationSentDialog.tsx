"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MailCheck, RefreshCw, X } from "lucide-react";

interface ConfirmationSentDialogProps {
  open: boolean;
  email: string;
  onClose: () => void;
  onResend: () => Promise<boolean>;
}

const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Displays an "Approved" dialog with an animated CircleLoad reading (0 -> 100%)
 * right after the Supabase confirmation email is dispatched, then shows a clear
 * instruction to click the confirmation link in the user's inbox (Option 2).
 */
export function ConfirmationSentDialog({
  open,
  email,
  onClose,
  onResend,
}: ConfirmationSentDialogProps) {
  const [phase, setPhase] = useState<"approved_loading" | "check_email">(
    "approved_loading"
  );
  const [progress, setProgress] = useState(0);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    setPhase("approved_loading");
    setProgress(0);
    setNotice(null);
    setCooldown(60);

    const started = performance.now();
    const duration = 1800;
    let rafId = 0;
    let advanceTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        advanceTimer = setTimeout(() => {
          setPhase("check_email");
        }, 350);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.style.overflow = prev;
      cancelAnimationFrame(rafId);
      if (advanceTimer) clearTimeout(advanceTimer);
    };
  }, [open, email]);

  useEffect(() => {
    if (!open || cooldown <= 0) return;
    const id = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [open, cooldown]);

  const handleResendClick = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setNotice(null);
    try {
      const ok = await onResend();
      if (ok) {
        setCooldown(60);
        setPhase("approved_loading");
        setProgress(0);
        const started = performance.now();
        const duration = 1500;
        const tick = (now: number) => {
          const ratio = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - ratio, 3);
          setProgress(Math.round(eased * 100));
          if (ratio < 1) {
            requestAnimationFrame(tick);
          } else {
            setTimeout(() => {
              setPhase("check_email");
              setNotice("A fresh confirmation link has been sent to your email.");
            }, 300);
          }
        };
        requestAnimationFrame(tick);
      }
    } finally {
      setResending(false);
    }
  };

  const strokeDashoffset =
    RING_CIRCUMFERENCE - (progress / 100) * RING_CIRCUMFERENCE;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center shadow-2xl sm:p-8"
          >
            {phase === "check_email" && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close confirmation dialog"
                className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F6F8FB] hover:text-black"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {phase === "approved_loading" ? (
              <div className="py-4">
                <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                  <svg
                    className="h-24 w-24 -rotate-90"
                    viewBox="0 0 96 96"
                    aria-hidden="true"
                  >
                    <circle
                      cx="48"
                      cy="48"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="6"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={RING_RADIUS}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </svg>
                  <span className="absolute text-sm font-semibold tabular-nums text-black">
                    {progress}%
                  </span>
                </div>

                <h2
                  id="confirm-dialog-title"
                  className="mt-5 text-xl font-semibold tracking-tight text-black"
                >
                  Approved
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  Sending confirmation link to{" "}
                  <strong className="break-all font-medium text-black">
                    {email}
                  </strong>
                  ...
                </p>
              </div>
            ) : (
              <div className="py-2">
                <motion.div
                  initial={{ scale: 0.78, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 24 }}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  <MailCheck className="h-8 w-8" aria-hidden="true" />
                </motion.div>

                <h2
                  id="confirm-dialog-title"
                  className="mt-5 text-xl font-semibold tracking-tight text-black"
                >
                  Approved — check your email
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  We sent a confirmation link to{" "}
                  <strong className="break-all font-medium text-black">
                    {email}
                  </strong>
                  . Open your inbox (or Spam folder) and tap the link to
                  activate your account and sign in.
                </p>

                {notice && (
                  <p
                    role="status"
                    className="mt-4 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    {notice}
                  </p>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857]"
                >
                  Back to sign in
                </button>

                <button
                  type="button"
                  disabled={cooldown > 0 || resending}
                  onClick={() => void handleResendClick()}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#059669] hover:text-[#0F172A] disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white"
                >
                  {resending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {cooldown > 0
                    ? `Resend confirmation link in ${cooldown}s`
                    : "Resend confirmation link"}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
