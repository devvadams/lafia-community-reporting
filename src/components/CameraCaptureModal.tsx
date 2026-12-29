"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  RefreshCw,
  X,
  AlertCircle,
  Loader2,
  Check,
  RotateCcw,
} from "lucide-react";

interface CameraCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

export function CameraCaptureModal({
  open,
  onClose,
  onCapture,
}: CameraCaptureModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [multipleCameras, setMultipleCameras] = useState(false);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const clearCapture = useCallback(() => {
    setCapturedUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setCapturedBlob(null);
  }, []);

  const startCamera = useCallback(
    async (preferredFacing: "environment" | "user") => {
      setError(null);
      setStarting(true);
      stopStream();

      if (
        typeof window !== "undefined" &&
        !window.isSecureContext
      ) {
        setStarting(false);
        setError(
          "Mobile browsers block live camera access over plain HTTP IP addresses. Open this app via HTTPS (for example npm run dev:https or an HTTPS deployment) to capture with your back camera, or use Upload photograph instead."
        );
        return;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStarting(false);
        setError(
          "Live camera access is not available in this browser or context. Camera streaming requires HTTPS (or localhost). You can use Upload photograph instead."
        );
        return;
      }

      try {
        // Prefer requested facing mode (back camera first on phones)
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: preferredFacing },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch {
          // Fallback to default camera (desktop webcams / single-camera devices)
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        // Check if device exposes more than one camera for the switch button
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === "videoinput");
          setMultipleCameras(videoInputs.length > 1);
        } catch {
          setMultipleCameras(false);
        }
      } catch (err) {
        const name = err instanceof Error ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setError(
            "Camera permission was denied. Allow camera access in your browser settings and retry."
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setError(
            "No camera device was detected on this device. Please use Upload photograph instead."
          );
        } else {
          setError(
            "Unable to start the camera. Close any other app using it and try again."
          );
        }
      } finally {
        setStarting(false);
      }
    },
    [stopStream]
  );

  // Open/close lifecycle + scroll lock
  useEffect(() => {
    if (!open) {
      stopStream();
      clearCapture();
      setError(null);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    startCamera(facingMode);

    return () => {
      document.body.style.overflow = prevOverflow;
      stopStream();
    };
    // Only restart when open toggles or facingMode explicitly changes
  }, [open, facingMode, startCamera, stopStream, clearCapture]);

  const handleClose = () => {
    stopStream();
    clearCapture();
    onClose();
  };

  const handleTakePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        clearCapture();
        const url = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setCapturedUrl(url);
        stopStream();
      },
      "image/jpeg",
      0.88
    );
  };

  const handleRetake = () => {
    clearCapture();
    startCamera(facingMode);
  };

  const handleConfirm = () => {
    if (!capturedBlob) return;
    const file = new File([capturedBlob], `lafia-report-${Date.now()}.jpg`, {
      type: "image/jpeg",
    });
    onCapture(file);
    clearCapture();
    stopStream();
    onClose();
  };

  const handleSwitchCamera = () => {
    clearCapture();
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={handleClose}
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-t-3xl border border-[#E2E8F0] bg-white shadow-2xl sm:rounded-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="camera-modal-title"
                  className="text-base font-semibold text-black"
                >
                  Capture photograph
                </h2>
                <p className="text-xs text-[#64748B]">
                  {facingMode === "environment"
                    ? "Using back camera (when available)"
                    : "Using front camera"}
                </p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close camera"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] transition-colors hover:text-black"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live viewfinder / preview */}
            <div className="relative aspect-[4/3] w-full bg-black sm:aspect-[16/10]">
              {capturedUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={capturedUrl}
                  alt="Captured report photograph"
                  className="h-full w-full object-contain bg-black"
                />
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover"
                />
              )}

              {starting && !capturedUrl && !error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 text-white">
                  <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
                  <span className="text-xs">Starting camera...</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#090D12] px-6 text-center text-white"
                >
                  <AlertCircle
                    className="h-7 w-7 text-[#FF8A8A]"
                    aria-hidden="true"
                  />
                  <p className="max-w-sm text-xs leading-relaxed text-[#CBD5E1]">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={() => startCamera(facingMode)}
                    className="mt-1 rounded-xl border border-slate-600 px-4 py-2 text-xs font-medium text-white hover:border-emerald-400"
                  >
                    Retry camera
                  </button>
                </div>
              )}

              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5">
              {capturedUrl ? (
                <>
                  <button
                    type="button"
                    onClick={handleRetake}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-black transition-colors hover:bg-[#F6F8FB]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirm}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] dark:bg-[#059669] dark:hover:bg-[#047857]"
                  >
                    <Check className="h-4 w-4" />
                    Use photograph
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    disabled={!multipleCameras || starting}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-xs font-medium text-black transition-colors hover:bg-[#F6F8FB] disabled:opacity-40"
                    title={
                      multipleCameras
                        ? "Switch between back and front camera"
                        : "Only one camera detected"
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Switch camera
                  </button>

                  <button
                    type="button"
                    onClick={handleTakePhoto}
                    disabled={starting || Boolean(error)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-[#065F46] active:scale-[0.98] disabled:opacity-50 dark:bg-[#059669] dark:hover:bg-[#047857]"
                  >
                    <Camera className="h-4 w-4" />
                    Capture photo
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
