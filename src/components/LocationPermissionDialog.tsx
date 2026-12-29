"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, AlertCircle, X } from "lucide-react";

interface LocationPermissionDialogProps {
  open: boolean;
  locating: boolean;
  errorMessage: string | null;
  insecureContext?: boolean;
  onEnableLocation: () => void;
  onDismissAfterError: () => void;
}

export function LocationPermissionDialog({
  open,
  locating,
  errorMessage,
  insecureContext = false,
  onEnableLocation,
  onDismissAfterError,
}: LocationPermissionDialogProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-dialog-title"
          aria-describedby="location-dialog-description"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-[#0F172A]/60 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Responsive modal: bottom sheet on mobile with safe-area padding, centered card on tablet/desktop */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-200 bg-white px-7 pt-7 pb-[max(2.25rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-[#111827] sm:max-w-md sm:rounded-2xl sm:p-10"
          >
            {/* Mobile grab bar */}
            <div
              className="mx-auto mb-7 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600 sm:hidden"
              aria-hidden="true"
            />

            {(errorMessage || insecureContext) && (
              <button
                type="button"
                onClick={onDismissAfterError}
                aria-label="Close location dialog"
                className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl text-[#475569] transition-colors hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <h2
              id="location-dialog-title"
              className="font-display pr-10 text-xl font-extrabold tracking-tight text-[#0F172A] dark:text-slate-50 sm:text-2xl"
            >
              Enable device location
            </h2>

            <p
              id="location-dialog-description"
              className="mt-4 text-sm leading-relaxed text-[#475569] dark:text-slate-300"
            >
              Allow location access so this report captures accurate coordinates
              within Lafia LGA and suggests the nearest ward.
            </p>

            {insecureContext && !errorMessage && (
              <div
                role="note"
                className="mt-6 rounded-xl border border-amber-200 bg-[#FFFBEB] px-4 py-3.5 text-xs leading-relaxed text-[#B45309] dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-300"
              >
                Mobile browsers require{" "}
                <strong className="font-semibold">https://</strong> for live GPS
                and camera access. Open this portal over HTTPS (or{" "}
                <code className="font-mono text-[11px]">npm run dev:https</code>
                ), or close this dialog to place the pin manually.
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                aria-live="assertive"
                className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs font-medium leading-relaxed text-[#BE123C] dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="mt-8">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onEnableLocation}
                disabled={locating}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-70 dark:bg-[#059669] dark:hover:bg-[#047857]"
              >
                {locating ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Getting device location...
                  </>
                ) : errorMessage ? (
                  "Try device location again"
                ) : (
                  "Enable device location"
                )}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
