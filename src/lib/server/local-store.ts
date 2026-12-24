import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { hashPassword } from "./crypto";
import { isWithinLafiaStudyBoundary, UNVERIFIED_AREA_NOTE } from "../geo";
import { getWardById } from "../wards";
import { detectPotentialDuplicates } from "../duplicates";
import { CONTROLLED_SEED_REPORTS } from "../seed-data";
import type {
  UserRole,
  ReportCategory,
  ReviewDecision,
  ReportStatus,
  LocationSource,
  WardSource,
  CommunityReport,
  AdminReportDetail,
  MapReportPoint,
  DashboardSummary,
  UserProfile,
} from "../types";

export interface StoredUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
}

export interface StoredImage {
  id: string;
  reportId: string;
  storagePath: string;
  originalFilename: string;
  contentType: "image/jpeg" | "image/png" | "image/webp";
  fileSizeBytes: number;
  uploadedAt: string;
}

export interface StoredReview {
  id: string;
  reportId: string;
  reviewerId: string;
  decision: ReviewDecision;
  note: string | null;
  reviewedAt: string;
}

export interface StoredStatusHistory {
  id: string;
  reportId: string;
  previousStatus: ReportStatus | null;
  newStatus: ReportStatus;
  changedBy: string;
  note: string | null;
  changedAt: string;
}

export interface StoredDuplicateFlag {
  id: string;
  reportId: string;
  matchedReportId: string;
  distanceMeters: number;
  hoursApart: number;
  textSimilarity: number;
  reason: string;
  createdAt: string;
}

export interface StoredReport {
  id: string;
  referenceCode: string;
  userId: string;
  category: ReportCategory;
  description: string;
  submittedAt: string;
  updatedAt: string;
  reviewDecision: ReviewDecision;
  status: ReportStatus;
  isTestData: boolean;
  location: {
    latitude: number;
    longitude: number;
    source: LocationSource;
    accuracyMeters: number | null;
    withinStudyBoundary: boolean;
    administrativeAreaId: string | null;
    wardSource?: WardSource;
    areaVerificationNote: string;
  };
}

export interface LocalStoreData {
  version: number;
  sequenceCounter: number;
  users: StoredUser[];
  reports: StoredReport[];
  images: StoredImage[];
  reviews: StoredReview[];
  statusHistory: StoredStatusHistory[];
  duplicateFlags: StoredDuplicateFlag[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "lafia-store.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const SECRET_PATH = path.join(DATA_DIR, ".session-secret");

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function getLocalSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  ensureDirectories();
  if (fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, "utf8").trim();
  }
  const generated = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

export function getUploadsDir(): string {
  ensureDirectories();
  return UPLOADS_DIR;
}

function buildInitialSeed(): LocalStoreData {
  const now = Date.now();
  const adminId = "usr-admin-0001";
  const residentId = "usr-res-0001";

  const users: StoredUser[] = [
    {
      id: adminId,
      email: "admin@lafia-demo.local",
      displayName: "Amina Bello (Admin)",
      role: "admin",
      passwordHash: hashPassword("AdminLafia2026!"),
      createdAt: new Date(now - 30 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: residentId,
      email: "resident@lafia-demo.local",
      displayName: "Ibrahim Musa",
      role: "resident",
      passwordHash: hashPassword("ResidentLafia2026!"),
      createdAt: new Date(now - 28 * 24 * 3600 * 1000).toISOString(),
    },
  ];

  const reports: StoredReport[] = [];
  const reviews: StoredReview[] = [];
  const statusHistory: StoredStatusHistory[] = [];
  const duplicateFlags: StoredDuplicateFlag[] = [];

  for (const item of CONTROLLED_SEED_REPORTS) {
    const id = `rpt-${crypto.randomUUID().slice(0, 8)}`;
    const submittedMs =
      now -
      item.daysAgo * 24 * 3600 * 1000 -
      (item.hoursOffset ?? 0) * 3600 * 1000;
    const submittedAt = new Date(submittedMs).toISOString();
    const within = isWithinLafiaStudyBoundary(item.latitude, item.longitude);

      const ward = getWardById(item.wardId);
      const areaNote = !within
        ? "Coordinates fall outside the approximate Lafia LGA study extent"
        : ward
          ? `${ward.label} — approximate ward reference (unverified polygon boundary)`
          : UNVERIFIED_AREA_NOTE;

      reports.push({
      id,
      referenceCode: item.referenceCode,
      userId: residentId,
      category: item.category,
      description: item.description,
      submittedAt,
      updatedAt: submittedAt,
      reviewDecision: item.reviewDecision,
      status: item.status,
      isTestData: true,
      location: {
        latitude: item.latitude,
        longitude: item.longitude,
        source: item.source,
        accuracyMeters: item.source === "browser_gps" ? 18 : null,
        withinStudyBoundary: within,
        administrativeAreaId: ward?.id ?? null,
        wardSource: ward ? "auto_suggested" : "unassigned",
        areaVerificationNote: areaNote,
      },
    });

    // Initial submitted status entry
    statusHistory.push({
      id: `sh-${crypto.randomUUID().slice(0, 8)}`,
      reportId: id,
      previousStatus: null,
      newStatus: "submitted",
      changedBy: residentId,
      note: "Initial submission (controlled test data).",
      changedAt: submittedAt,
    });

    if (item.status !== "submitted") {
      statusHistory.push({
        id: `sh-${crypto.randomUUID().slice(0, 8)}`,
        reportId: id,
        previousStatus: "submitted",
        newStatus: item.status,
        changedBy: adminId,
        note: "Updated during controlled prototype seed.",
        changedAt: new Date(submittedMs + 4 * 3600 * 1000).toISOString(),
      });
    }

    if (item.reviewDecision !== "pending_review") {
      reviews.push({
        id: `rv-${crypto.randomUUID().slice(0, 8)}`,
        reportId: id,
        reviewerId: adminId,
        decision: item.reviewDecision,
        note: item.reviewNote ?? "Seeded administrative review decision.",
        reviewedAt: new Date(submittedMs + 2 * 3600 * 1000).toISOString(),
      });
    }
  }

  // Run advisory duplicate detection across seeded reports
  const candidates = reports.map((r) => ({
    id: r.id,
    referenceCode: r.referenceCode,
    category: r.category,
    description: r.description,
    submittedAt: r.submittedAt,
    latitude: r.location.latitude,
    longitude: r.location.longitude,
    reviewDecision: r.reviewDecision,
  }));

  for (const target of candidates) {
    const matches = detectPotentialDuplicates(target, candidates);
    for (const match of matches) {
      const exists = duplicateFlags.some(
        (f) =>
          f.reportId === target.id && f.matchedReportId === match.matchedReportId
      );
      if (!exists) {
        duplicateFlags.push({
          id: `dup-${crypto.randomUUID().slice(0, 8)}`,
          reportId: target.id,
          matchedReportId: match.matchedReportId,
          distanceMeters: match.distanceMeters,
          hoursApart: match.hoursApart,
          textSimilarity: match.textSimilarity,
          reason: match.reason,
          createdAt: new Date().toISOString(),
        });
      }
    }
  }

  return {
    version: 1,
    sequenceCounter: 120,
    users,
    reports,
    images: [],
    reviews,
    statusHistory,
    duplicateFlags,
  };
}

export function readLocalStore(): LocalStoreData {
  ensureDirectories();
  if (!fs.existsSync(STORE_PATH)) {
    const seed = buildInitialSeed();
    writeLocalStore(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalStoreData;

    // Non-destructive migration: backfill ward IDs on existing seeded test
    // records created before the 13 Lafia wards list was added.
    const seedWardByRef = new Map(
      CONTROLLED_SEED_REPORTS.map((s) => [s.referenceCode, s.wardId ?? null])
    );
    let mutated = false;
    for (const report of parsed.reports) {
      if (
        report.isTestData &&
        !report.location.administrativeAreaId &&
        seedWardByRef.has(report.referenceCode)
      ) {
        const wid = seedWardByRef.get(report.referenceCode) ?? null;
        const ward = getWardById(wid);
        if (ward) {
          report.location.administrativeAreaId = ward.id;
          report.location.wardSource = "auto_suggested";
          report.location.areaVerificationNote = `${ward.label} — approximate ward reference (unverified polygon boundary)`;
          mutated = true;
        }
      }
    }
    if (mutated) {
      writeLocalStore(parsed);
    }

    return parsed;
  } catch {
    const seed = buildInitialSeed();
    writeLocalStore(seed);
    return seed;
  }
}

export function writeLocalStore(data: LocalStoreData): void {
  ensureDirectories();
  const tempPath = `${STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, STORE_PATH);
}

export function toPublicUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function hydrateCommunityReport(
  store: LocalStoreData,
  report: StoredReport,
  includeReporter: boolean
): CommunityReport {
  const user = store.users.find((u) => u.id === report.userId);
  const images = store.images
    .filter((img) => img.reportId === report.id)
    .map((img) => ({
      ...img,
      url: `/api/uploads/${img.id}`,
    }));
  const duplicateCount = store.duplicateFlags.filter(
    (f) => f.reportId === report.id
  ).length;

  return {
    id: report.id,
    referenceCode: report.referenceCode,
    userId: report.userId,
    ...(includeReporter
      ? {
          reporterDisplayName: user?.displayName ?? "Resident",
          reporterEmail: user?.email,
        }
      : {}),
    category: report.category,
    description: report.description,
    submittedAt: report.submittedAt,
    updatedAt: report.updatedAt,
    reviewDecision: report.reviewDecision,
    status: report.status,
    location: {
      ...report.location,
      administrativeAreaName:
        getWardById(report.location.administrativeAreaId)?.label ?? null,
    },
    images,
    isTestData: report.isTestData,
    duplicateCount,
  };
}

export function hydrateAdminDetail(
  store: LocalStoreData,
  report: StoredReport
): AdminReportDetail {
  const base = hydrateCommunityReport(store, report, true);
  const userMap = new Map(store.users.map((u) => [u.id, u.displayName]));
  const reportMap = new Map(store.reports.map((r) => [r.id, r]));

  const reviews = store.reviews
    .filter((r) => r.reportId === report.id)
    .sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt))
    .map((r) => ({
      ...r,
      reviewerName: userMap.get(r.reviewerId) ?? "Administrator",
    }));

  const statusHistory = store.statusHistory
    .filter((h) => h.reportId === report.id)
    .sort((a, b) => b.changedAt.localeCompare(a.changedAt))
    .map((h) => ({
      ...h,
      changedByName: userMap.get(h.changedBy) ?? "System",
    }));

  const duplicateFlags = store.duplicateFlags
    .filter((f) => f.reportId === report.id)
    .map((f) => {
      const matched = reportMap.get(f.matchedReportId);
      return {
        ...f,
        matchedReferenceCode: matched?.referenceCode ?? f.matchedReportId,
        matchedCategory: matched?.category ?? report.category,
        matchedDescription: matched?.description ?? "",
        matchedSubmittedAt: matched?.submittedAt ?? f.createdAt,
      };
    });

  return {
    ...base,
    reviews,
    statusHistory,
    duplicateFlags,
  };
}

export function computeDashboardSummary(
  store: LocalStoreData
): DashboardSummary {
  const byCategory: Record<ReportCategory, number> = {
    infrastructure: 0,
    flooding: 0,
    security: 0,
    public_health: 0,
  };
  const byStatus: Record<ReportStatus, number> = {
    submitted: 0,
    acknowledged: 0,
    in_progress: 0,
    resolved: 0,
  };

  let pendingReview = 0;
  let valid = 0;
  let duplicate = 0;
  let rejected = 0;

  const flaggedIds = new Set(store.duplicateFlags.map((f) => f.reportId));

  for (const r of store.reports) {
    byCategory[r.category] += 1;
    byStatus[r.status] += 1;
    if (r.reviewDecision === "pending_review") pendingReview += 1;
    if (r.reviewDecision === "valid") valid += 1;
    if (r.reviewDecision === "duplicate") duplicate += 1;
    if (r.reviewDecision === "rejected") rejected += 1;
  }

  let flaggedPossibleDuplicates = 0;
  for (const r of store.reports) {
    if (r.reviewDecision === "pending_review" && flaggedIds.has(r.id)) {
      flaggedPossibleDuplicates += 1;
    }
  }

  return {
    total: store.reports.length,
    pendingReview,
    valid,
    duplicate,
    rejected,
    flaggedPossibleDuplicates,
    byCategory,
    byStatus,
  };
}

/**
 * Returns strictly non-PII map report points (PRD Section 12.2 & FR-21..FR-23).
 */
export function queryMapPoints(
  store: LocalStoreData,
  filters: {
    category?: string | null;
    wardId?: string | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    includePending?: boolean;
  }
): MapReportPoint[] {
  const fromMs = filters.dateFrom ? new Date(filters.dateFrom).getTime() : null;
  const toMs = filters.dateTo
    ? new Date(`${filters.dateTo}T23:59:59.999Z`).getTime()
    : null;

  return store.reports
    .filter((r) => {
      if (r.reviewDecision === "valid") {
        // Always eligible
      } else if (filters.includePending && r.reviewDecision === "pending_review") {
        // Optional admin overlay only (excluded from accepted heatmap layer!)
      } else {
        return false;
      }

      if (
        filters.category &&
        filters.category !== "all" &&
        r.category !== filters.category
      ) {
        return false;
      }

      if (filters.wardId && filters.wardId !== "all") {
        if (filters.wardId === "unassigned") {
          if (r.location.administrativeAreaId) return false;
        } else if (r.location.administrativeAreaId !== filters.wardId) {
          return false;
        }
      }

      const subMs = new Date(r.submittedAt).getTime();
      if (fromMs !== null && Number.isFinite(fromMs) && subMs < fromMs) {
        return false;
      }
      if (toMs !== null && Number.isFinite(toMs) && subMs > toMs) {
        return false;
      }

      return true;
    })
    .map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      category: r.category,
      description: r.description,
      submittedAt: r.submittedAt,
      reviewDecision: r.reviewDecision,
      status: r.status,
      latitude: r.location.latitude,
      longitude: r.location.longitude,
      withinStudyBoundary: r.location.withinStudyBoundary,
      administrativeAreaId: r.location.administrativeAreaId,
      administrativeAreaName:
        getWardById(r.location.administrativeAreaId)?.label ?? null,
      areaVerificationNote: r.location.areaVerificationNote,
      isTestData: r.isTestData,
    }))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}
