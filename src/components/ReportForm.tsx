"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  Crosshair,
  Camera,
  Upload,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  MAX_IMAGE_SIZE_BYTES,
  type ReportCategory,
  type LocationSource,
  type WardSource,
} from "@/lib/types";
import { LAFIA_CENTER, isWithinLafiaStudyBoundary } from "@/lib/geo";
import { LAFIA_WARDS, getWardById, suggestNearestWard } from "@/lib/wards";
import { validateImageFile } from "@/lib/validation";
import { cn, formatCoordinates } from "@/lib/utils";
import { PageMotion, SNAPPY_TAP } from "./BrandAndMotion";
import { LocationPermissionDialog } from "./LocationPermissionDialog";
import { CameraCaptureModal } from "./CameraCaptureModal";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[340px] w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] text-sm text-[#64748B] sm:h-[380px]">
      Loading interactive map...
    </div>
  ),
});

interface SubmissionReceipt {
  referenceCode: string;
  wardLabel: string | null;
  addressLabel: string | null;
  withinStudyBoundary: boolean;
}

export function ReportForm() {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const categorySectionRef = useRef<HTMLDivElement | null>(null);

  // Step 1: Location & Ward
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [locationSource, setLocationSource] =
    useState<LocationSource>("manual_map");
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [locationDialogOpen, setLocationDialogOpen] = useState(true);
  const [locationDialogError, setLocationDialogError] = useState<string | null>(
    null
  );
  const [isInsecureOrigin, setIsInsecureOrigin] = useState(false);

  useEffect(() => {
    setIsInsecureOrigin(!window.isSecureContext);
  }, []);
  const [wardId, setWardId] = useState<string>("");
  const [wardSource, setWardSource] = useState<WardSource>("unassigned");
  const [addressLabel, setAddressLabel] = useState<string | null>(null);
  const [resolvingAddress, setResolvingAddress] = useState(false);

  // Reverse-geocode coordinates to a human-readable street/area/town/state label
  useEffect(() => {
    if (latitude === null || longitude === null) {
      setAddressLabel(null);
      setResolvingAddress(false);
      return;
    }

    const controller = new AbortController();
    setResolvingAddress(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/geocode/reverse?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setAddressLabel(null);
          return;
        }
        const data = (await res.json()) as { label?: string | null };
        setAddressLabel(data.label?.trim() || null);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setAddressLabel(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setResolvingAddress(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [latitude, longitude]);

  // Step 2: Report Details & Photo (Camera or Upload)
  const [category, setCategory] = useState<ReportCategory | "">("");
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoMethod, setPhotoMethod] = useState<"camera" | "upload" | null>(
    null
  );
  const [cameraOpen, setCameraOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

  const hasCoords = latitude !== null && longitude !== null;
  const withinBoundary = hasCoords
    ? isWithinLafiaStudyBoundary(latitude, longitude)
    : null;
  const selectedWard = getWardById(wardId);

  const applyCoordinateSuggestion = (lat: number, lng: number) => {
    if (!isWithinLafiaStudyBoundary(lat, lng)) {
      if (wardSource === "auto_suggested") {
        setWardId("");
        setWardSource("unassigned");
      }
      return;
    }

    const suggested = suggestNearestWard(lat, lng);
    if (suggested) {
      // Only overwrite ward if resident hasn't manually selected one
      if (wardSource !== "resident_selected") {
        setWardId(suggested.id);
        setWardSource("auto_suggested");
      }
    } else if (wardSource === "auto_suggested") {
      setWardId("");
      setWardSource("unassigned");
    }
  };

  const handleUseDeviceLocation = () => {
    setLocationNotice(null);
    setLocationDialogError(null);

    if (typeof window !== "undefined" && !window.isSecureContext) {
      const insecureMsg =
        "This phone is connected over plain HTTP (not HTTPS). Mobile browsers automatically block GPS and camera on insecure IP addresses like http://192.168.x.x:3000. Open this app via HTTPS (run npm run dev:https or deploy over HTTPS) to enable live GPS, or close this dialog to pick your location on the map.";
      setLocationNotice(insecureMsg);
      setLocationDialogError(insecureMsg);
      toast.error("HTTPS is required for live GPS on mobile devices.");
      return;
    }

    if (!navigator.geolocation) {
      const unsupportedMsg =
        "Phone / device location is not supported on this device. Close this dialog to tap the map and choose your ward from the 13 Lafia wards.";
      setLocationNotice(unsupportedMsg);
      setLocationDialogError(unsupportedMsg);
      toast.error("Phone / device location unavailable. Select manually on the map.");
      return;
    }

    const onSuccess = (position: GeolocationPosition) => {
      const lat = Number(position.coords.latitude.toFixed(6));
      const lng = Number(position.coords.longitude.toFixed(6));
      const accuracy = Number.isFinite(position.coords.accuracy)
        ? Math.round(position.coords.accuracy)
        : null;

      setLatitude(lat);
      setLongitude(lng);
      setAccuracyMeters(accuracy);
      setLocationSource("browser_gps");
      setLocating(false);
      setLocationDialogOpen(false);
      setLocationDialogError(null);
      setLocationNotice(null);

      if (isWithinLafiaStudyBoundary(lat, lng)) {
        applyCoordinateSuggestion(lat, lng);
        const suggested = suggestNearestWard(lat, lng);
        toast.success(
          suggested
            ? `Location captured. Suggested ward: ${suggested.label}.`
            : "Location captured. Please select your ward from the list."
        );
      } else {
        setLocationNotice(
          "Your coordinates fall outside the approximate Lafia LGA study extent. Select your ward below or tap the map to adjust the pin."
        );
        toast.info("Coordinates captured — adjust pin if needed.");
      }
    };

    const onFinalError = (err: GeolocationPositionError) => {
      setLocating(false);
      const lowerErr = (err.message || "").toLowerCase();
      const isSecureOriginErr =
        lowerErr.includes("secure origin") ||
        lowerErr.includes("only secure");

      const msg = isSecureOriginErr
        ? "This phone blocked live location because the site was opened over plain HTTP. Open the HTTPS address to enable phone/device location, or close this dialog to pick your location on the map."
        : err.code === err.PERMISSION_DENIED
          ? "Phone/device location permission was denied. Turn on Location Services on your phone and allow Location for this site, then retry (or close this dialog to place the pin on the map)."
          : "Could not read your phone/device location right now. Turn on Location Services (GPS/Wi-Fi) on your phone and retry, or close this dialog to place the pin on the map.";
      setLocationNotice(msg);
      setLocationDialogError(msg);
      toast.info("Turn on phone Location Services or tap the map.");
    };

    setLocating(true);
    // Try high-accuracy phone GPS first, then automatically fall back to
    // network-assisted phone/device location (solves indoor Android timeouts).
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      (err) => {
        if (
          err.code === err.POSITION_UNAVAILABLE ||
          err.code === err.TIMEOUT
        ) {
          navigator.geolocation.getCurrentPosition(onSuccess, onFinalError, {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 60000,
          });
          return;
        }
        onFinalError(err);
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  };

  const handleMapSelect = (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setLocationSource("manual_map");
    setAccuracyMeters(null);
    setLocationNotice(null);
    applyCoordinateSuggestion(lat, lng);
  };

  const handleWardSelect = (nextWardId: string) => {
    setWardId(nextWardId);
    setWardSource(nextWardId ? "resident_selected" : "unassigned");

    // If no coordinates are set yet — or the previous pin was outside Lafia —
    // gently place the pin at the ward's approximate reference center so
    // residents can fine-tune on the map.
    const ward = getWardById(nextWardId);
    if (ward && (!hasCoords || withinBoundary === false)) {
      setLatitude(ward.approxLat);
      setLongitude(ward.approxLng);
      setLocationSource("manual_map");
      setAccuracyMeters(null);
      setLocationNotice(
        `Map centred on the approximate area of ${ward.label}. Drag the pin or tap Use phone / device location for exact coordinates.`
      );
    }
  };

  const handleRecenterLafia = () => {
    const targetWard = getWardById(wardId);
    setLatitude(targetWard ? targetWard.approxLat : LAFIA_CENTER[0]);
    setLongitude(targetWard ? targetWard.approxLng : LAFIA_CENTER[1]);
    setLocationSource("manual_map");
    setAccuracyMeters(null);
    setLocationNotice(
      targetWard
        ? `Pin recentered on the approximate area of ${targetWard.label}. Tap or drag to adjust.`
        : "Pin recentered on central Lafia. Tap or drag to pick your exact location."
    );
  };

  const applyCapturedPhoto = (file: File, method: "camera" | "upload") => {
    const err = validateImageFile(file);
    if (err) {
      toast.error(err);
      return false;
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoMethod(method);
    setPhotoPreview(URL.createObjectURL(file));
    return true;
  };

  const handleFilePicked = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!applyCapturedPhoto(file, "upload")) {
      e.target.value = "";
    }
  };

  const removePhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    setPhotoMethod(null);
    if (uploadInputRef.current) uploadInputRef.current.value = "";
  };

  const resetForm = () => {
    setLatitude(null);
    setLongitude(null);
    setLocationSource("manual_map");
    setAccuracyMeters(null);
    setLocationNotice(null);
    setLocationDialogError(null);
    setLocationDialogOpen(true);
    setWardId("");
    setWardSource("unassigned");
    setAddressLabel(null);
    setResolvingAddress(false);
    setCategory("");
    setCategoryError(null);
    setDescription("");
    removePhoto();
    setReceipt(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!category) {
      setCategoryError(
        "Problem category is required. Select one of the four categories to continue."
      );
      categorySectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      toast.error("Please select a required problem category.");
      return;
    }
    setCategoryError(null);

    if (!hasCoords) {
      setLocationDialogOpen(true);
      toast.error(
        "Step 1: Enable device location or tap the map to select a location."
      );
      return;
    }
    if (!wardId) {
      toast.error("Step 1: Please select your ward in Lafia LGA.");
      return;
    }
    if (description.trim().length < 15) {
      toast.error(
        "Step 2: Provide a clear description (at least 15 characters)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("category", category);
      fd.append("description", description.trim());
      fd.append("latitude", String(latitude));
      fd.append("longitude", String(longitude));
      fd.append("locationSource", locationSource);
      fd.append("wardId", wardId);
      fd.append("wardSource", wardSource);
      if (accuracyMeters !== null) {
        fd.append("accuracyMeters", String(accuracyMeters));
      }
      if (photo) {
        fd.append("photo", photo);
      }

      const res = await fetch("/api/reports", {
        method: "POST",
        body: fd,
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to submit report.");
        return;
      }

      const referenceCode =
        data.report?.referenceCode ?? data.referenceCode ?? "LFA-SUBMITTED";
      setReceipt({
        referenceCode,
        wardLabel: selectedWard?.label ?? null,
        addressLabel,
        withinStudyBoundary: Boolean(data.withinStudyBoundary),
      });
      if (data.warning) {
        toast.warning(data.warning);
      } else {
        toast.success(`Report ${referenceCode} submitted.`);
      }
    } catch {
      toast.error("Network error while submitting report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (receipt) {
    return (
      <PageMotion className="mx-auto max-w-lg px-5 py-16 sm:py-24">
        <motion.div
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="rounded-2xl border border-[#E2E8F0] bg-white p-8 sm:p-10 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EBF5FF] text-[#2391FF]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-6 text-2xl font-semibold text-black">
            Report submitted
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#475569]">
            Recorded with operational status{" "}
            <strong className="font-medium text-black">Submitted</strong> and
            review decision{" "}
            <strong className="font-medium text-black">Pending review</strong>.
          </p>

          <div className="mt-7 space-y-2 rounded-xl bg-[#F6F8FB] p-5">
            <span className="block text-xs text-[#64748B]">Reference code</span>
            <span className="block text-xl font-semibold tabular-nums text-black">
              {receipt.referenceCode}
            </span>
            {receipt.wardLabel && (
              <span className="block pt-1 text-xs font-medium text-[#475569]">
                {receipt.wardLabel}
              </span>
            )}
            {receipt.addressLabel && (
              <span className="block text-xs leading-relaxed text-[#64748B]">
                {receipt.addressLabel}
              </span>
            )}
          </div>

          {!receipt.withinStudyBoundary && (
            <p className="mt-5 rounded-xl border border-[#FCA5A5] bg-[#FDECEC] px-4 py-3 text-xs leading-relaxed text-[#E00000]">
              Note: These coordinates fall outside the approximate Lafia LGA
              study extent. An administrator will review the placement.
            </p>
          )}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              href="/my-reports"
              className="rounded-xl bg-[#2391FF] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1A7FE6]"
            >
              View my reports
            </Link>
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-[#E2E8F0] px-6 py-3 text-sm font-medium text-black transition-colors hover:border-black hover:bg-[#F6F8FB]"
            >
              Submit another
            </button>
          </div>
        </motion.div>
      </PageMotion>
    );
  }

  return (
    <PageMotion className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
      <LocationPermissionDialog
        open={locationDialogOpen}
        locating={locating}
        errorMessage={locationDialogError}
        insecureContext={isInsecureOrigin}
        onEnableLocation={handleUseDeviceLocation}
        onDismissAfterError={() => {
          setLocationDialogOpen(false);
        }}
      />

      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => {
          if (applyCapturedPhoto(file, "camera")) {
            toast.success("Photograph captured from camera.");
          }
        }}
      />

      {/* Page Header */}
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
          Submit a community report
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#475569] sm:text-base">
          Start by enabling your device location and confirming your ward in
          Lafia LGA. Then describe the issue and capture or upload an optional
          photograph.
        </p>
      </div>

      {/* Clear 2-Step Indicator */}
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div
          className={cn(
            "flex items-center gap-3.5 rounded-2xl border px-5 py-4 transition-colors",
            hasCoords && wardId
              ? "border-[#2391FF]/40 bg-[#EBF5FF]/50"
              : "border-[#E2E8F0] bg-[#F6F8FB]"
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              hasCoords && wardId
                ? "bg-[#2391FF] text-white"
                : "bg-black text-white"
            )}
          >
            1
          </span>
          <div>
            <p className="text-sm font-semibold text-black">
              Location &amp; Ward
            </p>
            <p className="text-xs text-[#64748B]">
              Enable GPS or pick manually, then confirm ward
            </p>
          </div>
        </div>

        <div
          className={cn(
            "flex items-center gap-3.5 rounded-2xl border px-5 py-4 transition-colors",
            category && description.trim().length >= 15
              ? "border-[#2391FF]/40 bg-[#EBF5FF]/50"
              : "border-[#E2E8F0] bg-[#F6F8FB]"
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              category && description.trim().length >= 15
                ? "bg-[#2391FF] text-white"
                : "bg-white text-black border border-[#CBD5E1]"
            )}
          >
            2
          </span>
          <div>
            <p className="text-sm font-semibold text-black">
              Report Details &amp; Photo
            </p>
            <p className="text-xs text-[#64748B]">
              Category, description, and camera or file upload
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-8">
        {/* STEP 1: Enable Device Location + Map + 13 Wards List */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-4 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2391FF]">
                Step 1 of 2
              </p>
              <h2 className="mt-1 text-lg font-semibold text-black sm:text-xl">
                Enable device location &amp; select ward
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Allow location access for real GPS coordinates, or tap the map
                and select your ward below.
              </p>
            </div>

            <motion.button
              type="button"
              whileTap={SNAPPY_TAP}
              onClick={handleUseDeviceLocation}
              disabled={locating}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#065F46] disabled:opacity-60 dark:bg-[#059669] dark:hover:bg-[#047857]"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Crosshair className="h-4 w-4" aria-hidden="true" />
              )}
              {locating ? "Getting location..." : "Use phone / device location"}
            </motion.button>
          </div>

          {locationNotice && (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-[#CBD5E1] bg-[#F6F8FB] px-4 py-3.5 text-xs leading-relaxed text-[#334155]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#2391FF]" />
              <span>{locationNotice}</span>
            </div>
          )}

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Map Picker */}
            <div className="lg:col-span-7">
              <LocationPickerMap
                latitude={latitude}
                longitude={longitude}
                onSelect={handleMapSelect}
                heightClass="h-[340px] sm:h-[380px]"
              />
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                <p>
                  Tap anywhere on the map or drag the pin to adjust the
                  location. The dashed blue box shows the approximate Lafia LGA
                  study extent.
                </p>
                {withinBoundary === false && (
                  <button
                    type="button"
                    onClick={handleRecenterLafia}
                    className="shrink-0 font-medium text-[#2391FF] hover:underline"
                  >
                    Recenter on Lafia
                  </button>
                )}
              </div>
            </div>

            {/* Ward dropdown + captured coordinates summary */}
            <div className="flex flex-col justify-between gap-6 lg:col-span-5">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] p-5 sm:p-6">
                <label
                  htmlFor="wardId"
                  className="block text-sm font-semibold text-black"
                >
                  Ward in Lafia LGA
                </label>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  If your device location cannot identify the ward accurately,
                  choose your ward from the 13 Lafia wards below.
                </p>

                <select
                  id="wardId"
                  value={wardId}
                  required
                  onChange={(e) => handleWardSelect(e.target.value)}
                  className="mt-4 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-black transition-colors focus:border-[#2391FF] focus:outline-none"
                >
                  <option value="">Select a ward...</option>
                  {LAFIA_WARDS.map((ward) => (
                    <option key={ward.id} value={ward.id}>
                      {ward.label}
                    </option>
                  ))}
                </select>

                {selectedWard && (
                  <p className="mt-3 text-xs leading-relaxed text-[#475569]">
                    {wardSource === "auto_suggested" ? (
                      <>
                        <span className="font-medium text-[#2391FF]">
                          Suggested from coordinates
                        </span>{" "}
                        — please confirm or change if needed.
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-black">
                          Selected by resident
                        </span>{" "}
                        (official ward polygon boundary not loaded).
                      </>
                    )}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 text-xs">
                <div className="flex items-center gap-2 font-semibold text-black">
                  <MapPin className="h-4 w-4 text-[#2391FF]" />
                  Captured location summary
                </div>

                {hasCoords ? (
                  <div className="mt-4 space-y-3">
                    <div className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] px-3.5 py-2.5">
                      <span className="block text-[11px] font-medium text-[#64748B]">
                        Detected location
                      </span>
                      <span className="mt-0.5 block text-xs font-medium leading-relaxed text-black">
                        {resolvingAddress ? (
                          <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Spelling out location name...
                          </span>
                        ) : addressLabel ? (
                          addressLabel
                        ) : selectedWard ? (
                          `${selectedWard.label}, Lafia LGA, Nasarawa State, Nigeria`
                        ) : (
                          "Pin selected — see coordinates below"
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Coordinates</span>
                      <span className="font-semibold tabular-nums text-black">
                        {formatCoordinates(latitude, longitude)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Capture source</span>
                      <span className="font-medium text-black">
                        {locationSource === "browser_gps"
                          ? `Phone / device location${accuracyMeters ? ` (±${accuracyMeters} m)` : ""}`
                          : "Manual map pin"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Study extent</span>
                      <span
                        className={
                          withinBoundary
                            ? "font-medium text-[#2391FF]"
                            : "font-medium text-[#E00000]"
                        }
                      >
                        {withinBoundary
                          ? "Inside Lafia extent"
                          : "Outside Lafia extent"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 leading-relaxed text-[#64748B]">
                    No coordinates captured yet. Click{" "}
                    <strong className="font-medium text-black">
                      Use phone / device location
                    </strong>{" "}
                    above or tap the map.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* STEP 2: Category, Description & Photo Capture / Upload */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8">
          <div className="border-b border-[#E2E8F0] pb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2391FF]">
              Step 2 of 2
            </p>
            <h2 className="mt-1 text-lg font-semibold text-black sm:text-xl">
              Describe the problem &amp; add photo evidence
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Select one category, explain what needs attention, and optionally
              capture a photo with your phone or upload one.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Category Dropdown & Description */}
            <div className="space-y-6 lg:col-span-7">
              <div
                ref={categorySectionRef}
                className={cn(
                  "rounded-xl transition-all",
                  categoryError
                    ? "border border-[#E00000] bg-[#FDECEC]/30 p-4"
                    : ""
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="category"
                    className="block text-sm font-semibold text-black"
                  >
                    Problem category{" "}
                    <span className="text-[#E00000]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span className="text-[11px] font-medium text-[#E00000]">
                    Required
                  </span>
                </div>

                <select
                  id="category"
                  name="category"
                  required
                  value={category}
                  aria-invalid={Boolean(categoryError)}
                  onChange={(e) => {
                    setCategory(e.target.value as ReportCategory | "");
                    setCategoryError(null);
                  }}
                  className="mt-2.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-black transition-colors focus:border-[#2391FF] focus:outline-none"
                >
                  <option value="">Select a problem category...</option>
                  {CATEGORY_OPTIONS.map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_META[key].label}
                    </option>
                  ))}
                </select>

                {category ? (
                  <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-[#475569]">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: CATEGORY_META[category].color }}
                      aria-hidden="true"
                    />
                    <span>{CATEGORY_META[category].description}</span>
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#64748B]">
                    Choose from Infrastructure, Flooding, Security, or Public
                    Health.
                  </p>
                )}

                {categoryError && (
                  <p
                    role="alert"
                    className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#E00000]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {categoryError}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="description"
                    className="block text-sm font-semibold text-black"
                  >
                    Description{" "}
                    <span className="text-[#E00000]" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span className="text-xs tabular-nums text-[#64748B]">
                    {description.length}/1500
                  </span>
                </div>
                <textarea
                  id="description"
                  rows={6}
                  maxLength={1500}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you observed, exact street or landmark nearby, and how long it has been present (minimum 15 characters)."
                  className="mt-2.5 w-full resize-y rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm leading-relaxed text-black placeholder:text-[#94A3B8] transition-colors focus:border-[#2391FF] focus:outline-none"
                />
              </div>
            </div>

            {/* Camera Capture OR File Upload */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-black">
                    Photograph (optional)
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    Max {MAX_IMAGE_SIZE_BYTES / (1024 * 1024)} MB
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  Capture directly with your phone camera or upload a JPEG, PNG,
                  or WebP image from your device. Photos are visible only to you
                  and authorised administrators.
                </p>

                {photoPreview && photo ? (
                  <div className="mt-5 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                    <div className="relative aspect-[4/3] w-full bg-[#F6F8FB]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoPreview}
                        alt="Selected report photograph preview"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={removePhoto}
                        aria-label="Remove photograph"
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white transition-colors hover:bg-[#E00000]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-4 py-3 text-xs text-[#475569]">
                      <span className="truncate">
                        {photoMethod === "camera" ? "Captured: " : "Uploaded: "}
                        {photo.name}
                      </span>
                      <span className="shrink-0 tabular-nums font-medium">
                        {(photo.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    <motion.button
                      type="button"
                      whileTap={SNAPPY_TAP}
                      onClick={() => setCameraOpen(true)}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#2391FF] bg-white px-5 py-4 text-sm font-medium text-[#2391FF] transition-colors hover:bg-[#2391FF] hover:text-white"
                    >
                      <Camera className="h-4 w-4" />
                      Capture with phone camera
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={SNAPPY_TAP}
                      onClick={() => uploadInputRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-4 text-sm font-medium text-black transition-colors hover:border-[#2391FF] hover:text-[#2391FF]"
                    >
                      <Upload className="h-4 w-4" />
                      Upload photograph
                    </motion.button>
                  </div>
                )}

                {/* Hidden file upload input */}
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFilePicked}
                  className="sr-only"
                />
              </div>
            </div>
          </div>

          {/* Submit footer bar */}
          <div className="mt-8 flex flex-col gap-4 border-t border-[#E2E8F0] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-[#64748B]">
              Resident emails are never displayed on map views. Reports start as{" "}
              <strong className="font-medium text-black">Pending review</strong>{" "}
              and{" "}
              <strong className="font-medium text-black">Submitted</strong>.
            </p>
            <motion.button
              type="submit"
              whileTap={SNAPPY_TAP}
              disabled={submitting}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2391FF] px-8 py-3.5 text-sm font-medium text-white transition-colors hover:bg-[#1A7FE6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit report
            </motion.button>
          </div>
        </section>
      </form>
    </PageMotion>
  );
}
