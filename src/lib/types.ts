export type UserRole = "resident" | "admin" | "system_admin";

export type ReportCategory =
  | "infrastructure"
  | "flooding"
  | "security"
  | "public_health";

export type ReviewDecision =
  | "pending_review"
  | "valid"
  | "duplicate"
  | "rejected";

export type ReportStatus =
  | "submitted"
  | "acknowledged"
  | "in_progress"
  | "resolved";

export type LocationSource = "browser_gps" | "manual_map";

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: string;
}

export type WardSource =
  | "auto_suggested"
  | "resident_selected"
  | "unassigned";

export interface ReportLocation {
  latitude: number;
  longitude: number;
  source: LocationSource;
  accuracyMeters: number | null;
  withinStudyBoundary: boolean;
  administrativeAreaId: string | null;
  administrativeAreaName: string | null;
  wardSource?: WardSource;
  areaVerificationNote: string;
}

export interface ReportImage {
  id: string;
  reportId: string;
  storagePath: string;
  originalFilename: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  fileSizeBytes: number;
  uploadedAt: string;
  url: string;
}

export interface ReportReviewRecord {
  id: string;
  reportId: string;
  reviewerId: string;
  reviewerName: string;
  decision: ReviewDecision;
  note: string | null;
  reviewedAt: string;
}

export interface ReportStatusHistoryRecord {
  id: string;
  reportId: string;
  previousStatus: ReportStatus | null;
  newStatus: ReportStatus;
  changedBy: string;
  changedByName: string;
  note: string | null;
  changedAt: string;
}

export interface DuplicateFlagRecord {
  id: string;
  reportId: string;
  matchedReportId: string;
  matchedReferenceCode: string;
  matchedCategory: ReportCategory;
  matchedDescription: string;
  matchedSubmittedAt: string;
  distanceMeters: number;
  hoursApart: number;
  textSimilarity: number;
  reason: string;
  createdAt: string;
}

export interface CommunityReport {
  id: string;
  referenceCode: string;
  userId: string;
  reporterDisplayName?: string;
  reporterEmail?: string;
  category: ReportCategory;
  description: string;
  submittedAt: string;
  updatedAt: string;
  reviewDecision: ReviewDecision;
  status: ReportStatus;
  location: ReportLocation;
  images: ReportImage[];
  isTestData: boolean;
  duplicateCount: number;
}

export interface AdminReportDetail extends CommunityReport {
  reviews: ReportReviewRecord[];
  statusHistory: ReportStatusHistoryRecord[];
  duplicateFlags: DuplicateFlagRecord[];
}

export interface MapReportPoint {
  id: string;
  referenceCode: string;
  category: ReportCategory;
  description: string;
  submittedAt: string;
  reviewDecision: ReviewDecision;
  status: ReportStatus;
  latitude: number;
  longitude: number;
  withinStudyBoundary: boolean;
  administrativeAreaId: string | null;
  administrativeAreaName: string | null;
  areaVerificationNote: string;
  isTestData: boolean;
}

export interface DashboardSummary {
  total: number;
  pendingReview: number;
  valid: number;
  duplicate: number;
  rejected: number;
  flaggedPossibleDuplicates: number;
  byCategory: Record<ReportCategory, number>;
  byStatus: Record<ReportStatus, number>;
}

export const CATEGORY_META: Record<
  ReportCategory,
  { label: string; shortLabel: string; description: string; color: string; tint: string }
> = {
  infrastructure: {
    label: "Infrastructure",
    shortLabel: "Infrastructure",
    description: "Roads, drainage channels, bridges, culverts, streetlights, and public utilities.",
    color: "#2391FF",
    tint: "#EBF5FF",
  },
  flooding: {
    label: "Flooding",
    shortLabel: "Flooding",
    description: "Standing floodwater, blocked waterways, erosion, and stormwater overflow.",
    color: "#30AFFF",
    tint: "#E6F7FF",
  },
  security: {
    label: "Security",
    shortLabel: "Security",
    description: "Non-emergency neighbourhood safety concerns, unlit corridors, and vandalism.",
    color: "#E00000",
    tint: "#FDECEC",
  },
  public_health: {
    label: "Public Health",
    shortLabel: "Public Health",
    description: "Open waste dumping, stagnant water, sanitation gaps, and blocked refuse sites.",
    color: "#000000",
    tint: "#F1F5F9",
  },
};

export const REVIEW_DECISION_META: Record<
  ReviewDecision,
  { label: string; description: string; bg: string; text: string; border: string }
> = {
  pending_review: {
    label: "Pending review",
    description: "Awaiting administrator assessment.",
    bg: "#F6F8FB",
    text: "#334155",
    border: "#CBD5E1",
  },
  valid: {
    label: "Valid",
    description: "Accepted for operational tracking and density mapping.",
    bg: "#EBF5FF",
    text: "#2391FF",
    border: "#93C5FD",
  },
  duplicate: {
    label: "Duplicate",
    description: "Marked as duplicating an existing submission. Excluded from heatmap.",
    bg: "#F1F5F9",
    text: "#000000",
    border: "#94A3B8",
  },
  rejected: {
    label: "Rejected",
    description: "Not accepted after review. Excluded from heatmap.",
    bg: "#FDECEC",
    text: "#E00000",
    border: "#FCA5A5",
  },
};

export const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; step: number; bg: string; text: string; dot: string }
> = {
  submitted: {
    label: "Submitted",
    step: 1,
    bg: "#F6F8FB",
    text: "#475569",
    dot: "#94A3B8",
  },
  acknowledged: {
    label: "Acknowledged",
    step: 2,
    bg: "#E6F7FF",
    text: "#0077CC",
    dot: "#30AFFF",
  },
  in_progress: {
    label: "In progress",
    step: 3,
    bg: "#EBF5FF",
    text: "#2391FF",
    border: "#2391FF",
    dot: "#2391FF",
  } as { label: string; step: number; bg: string; text: string; dot: string },
  resolved: {
    label: "Resolved",
    step: 4,
    bg: "#000000",
    text: "#FFFFFF",
    dot: "#000000",
  },
};

export const CATEGORY_OPTIONS: ReportCategory[] = [
  "infrastructure",
  "flooding",
  "security",
  "public_health",
];

export const REVIEW_DECISION_OPTIONS: ReviewDecision[] = [
  "pending_review",
  "valid",
  "duplicate",
  "rejected",
];

export const REPORT_STATUS_OPTIONS: ReportStatus[] = [
  "submitted",
  "acknowledged",
  "in_progress",
  "resolved",
];

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
