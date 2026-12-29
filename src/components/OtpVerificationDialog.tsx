"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, RefreshCw, X } from "lucide-react";
import type { UserProfile } from "@/lib/types";

interface OtpVerificationDialogProps {
  open: boolean;
  email: string;
  onClose: () => void;
  onVerified: (user: UserProfile) => void;
  onResend: () => Promise<boolean>;
}

const CODE_LENGTH = 6;
const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Displays:
 * 1) "Approved" dialog with an animated CircleLoad progress reading right
 *    after the 6-digit OTP email is sent.
 * 2) Clean 6-digit OTP entry inputs with paste & auto-advance.
 * 3) Final "Approved" checkmark state when the OTP is verified.
 */
export function OtpVerificationDialog({
  open,
  email,
  onClose,
  onVerified,
  onResend,
}: OtpVerificationDialogProps) {
  const [phase, setPhase] = useState<"sending_approved" | "enter_otp" | "verified">("sending_approved");
  const [progress, setProgress] = useState(0);
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(""));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const verifiedUserRef = useRef<UserProfile | null>(null);

  // Lock page scroll while open & reset state cleanly on open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    setPhase("sending_approved");
    setProgress(0);
    setDigits(Array(CODE_LENGTH).fill(""));
    setError(null);
    setNotice(null);
    setCooldown(60);

    // Smooth CircleLoad reading from 0 -> 100 over ~1.9s, then advance to OTP input.
    const started = performance.now();
    const duration = 1900;
    let rafId = 0;
    let advanceTimer: ReturnType<typeof setTimeout> | null = null;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - started) / duration);
      // Smooth ease-out curve for the circular reading
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        advanceTimer = setTimeout(() => {
          setPhase("enter_otp");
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

  // Focus first OTP digit when entering the input phase.
  useEffect(() => {
    if (open && phase === "enter_otp") {
      const t = setTimeout(() => inputRefs.current[0]?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [open, phase]);

  // Resend cooldown ticker.
  useEffect(() => {
    if (!open || cooldown <= 0) return;
    const id = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [open, cooldown]);

  const code = digits.join("");

  const submitCode = async (otpCode: string) => {
    if (otpCode.length !== CODE_LENGTH || verifying) return;
    setVerifying(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token: otpCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setError(data.error ?? "Invalid or expired 6-digit code.");
        return;
      }

      verifiedUserRef.current = data.user;
      setPhase("verified");
      setTimeout(() => {
        if (verifiedUserRef.current) {
          onVerified(verifiedUserRef.current);
        }
      }, 1100);
    } catch {
      setError("Network error while verifying code. Please try again.");
    } finally {
      setVerifying(false);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    const next = [...digits];
    // Handle multi-char typing/autofill cleanly
    const chars = clean.slice(0, CODE_LENGTH - index).split("");
    chars.forEach((ch, offset) => {
      next[index + offset] = ch;
    });
    setDigits(next);
    setError(null);

    const nextIndex = Math.min(CODE_LENGTH - 1, index + chars.length);
    inputRefs.current[nextIndex]?.focus();

    const joined = next.join("");
    if (joined.length === CODE_LENGTH && !next.includes("")) {
      void submitCode(joined);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(CODE_LENGTH).fill("");
    pasted.split("").forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    setError(null);
    const focusIdx = Math.min(CODE_LENGTH - 1, pasted.length - 1);
    inputRefs.current[focusIdx]?.focus();
    if (pasted.length === CODE_LENGTH) {
      void submitCode(pasted);
    }
  };

  const handleResendClick = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const ok = await onResend();
      if (ok) {
        setCooldown(60);
        setDigits(Array(CODE_LENGTH).fill(""));
        setPhase("sending_approved");
        setProgress(0);
        const started = performance.now();
        const duration = 1600;
        const tick = (now: number) => {
          const ratio = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - ratio, 3);
          setProgress(Math.round(eased * 100));
          if (ratio < 1) {
            requestAnimationFrame(tick);
          } else {
            setTimeout(() => {
              setPhase("enter_otp");
              setNotice("A fresh 6-digit code has been sent to your email.");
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
          aria-labelledby="otp-dialog-title"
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
            {phase === "enter_otp" && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close verification dialog"
                className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F6F8FB] hover:text-black"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {phase === "sending_approved" && (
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
                  id="otp-dialog-title"
                  className="mt-5 text-xl font-semibold tracking-tight text-black"
                >
                  Approved
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  A 6-digit verification code has been sent to{" "}
                  <strong className="font-medium text-black break-all">
                    {email}
                  </strong>
                  . Preparing verification...
                </p>

                <button
                  type="button"
                  onClick={() => setPhase("enter_otp")}
                  className="mt-6 text-xs font-semibold text-[#047857] hover:underline dark:text-emerald-400"
                >
                  Enter code now
                </button>
              </div>
            )}

            {phase === "enter_otp" && (
              <div>
                <h2
                  id="otp-dialog-title"
                  className="text-xl font-semibold tracking-tight text-black"
                >
                  Enter 6-digit code
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                  Check your inbox for the 6-digit OTP sent to{" "}
                  <strong className="font-medium text-black break-all">
                    {email}
                  </strong>
                  .
                </p>

                <div
                  className="mt-6 flex items-center justify-center gap-2"
                  onPaste={handlePaste}
                >
                  {digits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        inputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete={idx === 0 ? "one-time-code" : "off"}
                      maxLength={CODE_LENGTH}
                      aria-label={`Digit ${idx + 1} of ${CODE_LENGTH}`}
                      value={digit}
                      onChange={(e) => handleDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(idx, e)}
                      disabled={verifying}
                      className="h-12 w-10 rounded-xl border border-slate-200 bg-slate-50 text-center text-lg font-semibold tabular-nums text-[#0F172A] transition-colors focus:border-[#059669] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-50 dark:focus:border-emerald-400 dark:focus:bg-[#111827] sm:h-13 sm:w-11"
                    />
                  ))}
                </div>

                {notice && (
                  <p
                    role="status"
                    className="mt-4 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-3 py-2 text-xs font-medium text-[#047857] dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    {notice}
                  </p>
                )}

                {error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-[#BE123C] dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={code.length !== CODE_LENGTH || verifying}
                  onClick={() => void submitCode(code)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#059669] dark:hover:bg-[#047857]"
                >
                  {verifying && <Loader2 className="h-4 w-4 animate-spin" />}
                  Verify &amp; continue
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
                    ? `Resend 6-digit code in ${cooldown}s`
                    : "Resend 6-digit code"}
                </button>
              </div>
            )}

            {phase === "verified" && (
              <div className="py-5">
                <motion.div
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 360, damping: 24 }}
                  className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857] dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  <Check className="h-10 w-10 stroke-[2.5]" aria-hidden="true" />
                </motion.div>
                <h2
                  id="otp-dialog-title"
                  className="mt-5 text-xl font-semibold tracking-tight text-black"
                >
                  Approved
                </h2>
                <p className="mt-2 text-xs text-[#475569]">
                  Email verified. Taking you to your workspace...
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
