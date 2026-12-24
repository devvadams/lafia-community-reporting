import { haversineDistanceMeters } from "./geo";
import type { ReportCategory, ReviewDecision } from "./types";

/**
 * Advisory Duplicate Detection Engine (PRD FR-20 & Section 7.4).
 *
 * Rules:
 * - Never automatically deletes or rejects any report.
 * - Flags potentially similar reports for human administrator review using
 *   configurable thresholds: category match, proximity (default 350 m),
 *   time window (default 72 hours), and token similarity (default 0.20).
 */
export const DUPLICATE_THRESHOLDS = {
  maxDistanceMeters: 350,
  maxHoursApart: 72,
  minSimilarity: 0.20,
} as const;

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "near", "has", "have",
  "been", "are", "was", "were", "very", "after", "along", "into", "over", "not",
  "there", "here", "our", "its", "about", "around", "area", "road", "lafia",
]);

function tokenize(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
  return new Set(cleaned);
}

/**
 * Jaccard token similarity (0 to 1) for concise, explainable matching.
 */
export function computeTextSimilarity(a: string, b: string): number {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateCandidateInput {
  id: string;
  referenceCode: string;
  category: ReportCategory;
  description: string;
  submittedAt: string;
  latitude: number;
  longitude: number;
  reviewDecision: ReviewDecision;
}

export interface DetectedDuplicateMatch {
  matchedReportId: string;
  distanceMeters: number;
  hoursApart: number;
  textSimilarity: number;
  reason: string;
}

export function detectPotentialDuplicates(
  target: DuplicateCandidateInput,
  existing: DuplicateCandidateInput[]
): DetectedDuplicateMatch[] {
  const targetTime = new Date(target.submittedAt).getTime();
  const matches: DetectedDuplicateMatch[] = [];

  for (const candidate of existing) {
    if (candidate.id === target.id) continue;
    if (candidate.category !== target.category) continue;
    if (candidate.reviewDecision === "rejected") continue;

    const candidateTime = new Date(candidate.submittedAt).getTime();
    const hoursApart = Math.abs(targetTime - candidateTime) / (1000 * 60 * 60);
    if (hoursApart > DUPLICATE_THRESHOLDS.maxHoursApart) continue;

    const distanceMeters = haversineDistanceMeters(
      target.latitude,
      target.longitude,
      candidate.latitude,
      candidate.longitude
    );
    if (distanceMeters > DUPLICATE_THRESHOLDS.maxDistanceMeters) continue;

    const textSimilarity = computeTextSimilarity(
      target.description,
      candidate.description
    );

    // Flag if either strong proximity (< 150m) OR text similarity meets threshold
    if (
      textSimilarity >= DUPLICATE_THRESHOLDS.minSimilarity ||
      distanceMeters <= 150
    ) {
      const distLabel = `${Math.round(distanceMeters)} m away`;
      const timeLabel =
        hoursApart < 1
          ? "within 1 hour"
          : `${Math.round(hoursApart)} h apart`;
      const simLabel = `${Math.round(textSimilarity * 100)}% keyword overlap`;

      matches.push({
        matchedReportId: candidate.id,
        distanceMeters: Math.round(distanceMeters),
        hoursApart: Number(hoursApart.toFixed(1)),
        textSimilarity: Number(textSimilarity.toFixed(2)),
        reason: `Same category, ${distLabel}, ${timeLabel}, ${simLabel}.`,
      });
    }
  }

  return matches.sort((a, b) => a.distanceMeters - b.distanceMeters).slice(0, 5);
}
