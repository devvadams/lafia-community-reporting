import { z } from "zod";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  CATEGORY_OPTIONS,
  REVIEW_DECISION_OPTIONS,
  REPORT_STATUS_OPTIONS,
} from "./types";
import { LAFIA_WARDS } from "./wards";

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Please enter your name (at least 2 characters).")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const emailOnlySchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

export const verifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit verification code from your email."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((val) => val.password === val.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

import { isValidCoordinatePair } from "./geo";

const VALID_WARD_IDS = LAFIA_WARDS.map((w) => w.id) as [string, ...string[]];

export const submitReportSchema = z.object({
  category: z.enum(CATEGORY_OPTIONS as [string, ...string[]], {
    message: "Select one of the four problem categories.",
  }),
  description: z
    .string()
    .trim()
    .min(15, "Provide a clear description (at least 15 characters).")
    .max(1500, "Description must be 1,500 characters or fewer."),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  locationSource: z.enum(["browser_gps", "manual_map"]),
  accuracyMeters: z.number().finite().min(0).max(50000).nullable().optional(),
  wardId: z
    .enum(VALID_WARD_IDS)
    .nullable()
    .optional(),
  wardSource: z
    .enum(["auto_suggested", "resident_selected", "unassigned"])
    .optional(),
}).refine((val) => isValidCoordinatePair(val.latitude, val.longitude), {
  message: "Valid latitude and longitude coordinates are required.",
  path: ["latitude"],
});

export const reviewDecisionSchema = z.object({
  decision: z.enum(REVIEW_DECISION_OPTIONS as [string, ...string[]]),
  note: z.string().trim().max(500).optional().nullable(),
});

export const updateStatusSchema = z.object({
  status: z.enum(REPORT_STATUS_OPTIONS as [string, ...string[]]),
  note: z.string().trim().max(500).optional().nullable(),
});

export function validateImageFile(file: { type: string; size: number }): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return "Only JPEG, PNG, or WebP images are allowed.";
  }
  if (file.size <= 0) {
    return "The selected file appears to be empty.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Photograph must be 5 MB or smaller.";
  }
  return null;
}
