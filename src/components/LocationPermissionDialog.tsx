"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crosshair, Loader2, AlertCircle, X, ShieldAlert } from "lucide-react";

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
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Responsive modal: bottom sheet on mobile with safe-area padding, centered dialog on tablet/desktop */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-[#E2E8F0] bg-white px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-2xl sm:p-9"
          >
            {/* Mobile grab bar */}
            <div
              className="mx-auto mb-6 h-1 w-10 rounded-full bg-[#CBD5E1] sm:hidden"
              aria-hidden="true"
            />

            {(errorMessage || insecureContext) && (
              <button
                type="button"
                onClick={onDismissAfterError}
                aria-label="Close location dialog"
                className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl text-[#475569] transition-colors hover:bg-[#F6F8FB] hover:text-black"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <h2
              id="location-dialog-title"
              className="pr-10 text-xl font-semibold tracking-tight text-black sm:text-2xl"
            >
              Enable phone / device location
            </h2>

            <p
              id="location-dialog-description"
              className="mt-3.5 text-sm leading-relaxed text-[#475569]"
            >
              Please allow your phone or device location before proceeding so
              this report can capture accurate coordinates within Lafia LGA and
              suggest the nearest ward.
            </p>

            <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
              Your email address is never displayed on map views.
            </p>

            {insecureContext && !errorMessage && (
              <div
                role="note"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#CBD5E1] bg-[#F6F8FB] px-4 py-3.5 text-xs leading-relaxed text-[#334155]"
              >
                <ShieldAlert
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0F6FE0] dark:text-[#5DB2FF]"
                  aria-hidden="true"
                />
                <span>
                  Mobile browsers block GPS over plain{" "}
                  <strong className="font-semibold text-black">http://</strong>{" "}
                  IP addresses. Open this site over{" "}
                  <strong className="font-semibold text-black">https://</strong>{" "}
                  (for example{" "}
                  <code className="font-mono text-[11px]">npm run dev:https</code>{" "}
                  or an HTTPS tunnel) for live GPS and camera access, or close
                  this dialog to place the pin on the map.
                </span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                aria-live="assertive"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FCA5A5] bg-[#FDECEC] px-4 py-3.5 text-xs font-medium leading-relaxed text-[#B91C1C] dark:border-[#FF7B7B]/45 dark:bg-[#2A1216] dark:text-[#FF9E9E]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="mt-7">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={onEnableLocation}
                disabled={locating}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0F6FE0] px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#0B5CC0] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {locating ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Getting phone / device location...
                  </>
                ) : (
                  <>
                    <Crosshair className="h-4 w-4" aria-hidden="true" />
                    {errorMessage
                      ? "Try phone / device location again"
                      : "Use phone / device location"}
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
