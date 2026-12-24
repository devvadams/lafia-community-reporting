import type {
  ReportCategory,
  ReviewDecision,
  ReportStatus,
  LocationSource,
} from "./types";

export interface SeedReportItem {
  referenceCode: string;
  category: ReportCategory;
  description: string;
  daysAgo: number;
  hoursOffset?: number;
  latitude: number;
  longitude: number;
  wardId?: string | null;
  source: LocationSource;
  reviewDecision: ReviewDecision;
  status: ReportStatus;
  reviewNote?: string;
}

/**
 * Controlled spatial test dataset for Lafia Metropolis (PRD Section 15.2).
 * These records are strictly synthetic test points for demonstrating mapping,
 * filtering, duplicate flagging, and heatmap density rendering.
 */
export const CONTROLLED_SEED_REPORTS: SeedReportItem[] = [
  // Flooding cluster near Makama / Shendam Road corridor (accepted)
  {
    referenceCode: "LFA-2026-0101",
    category: "flooding",
    description:
      "Blocked concrete drainage channel causing standing stormwater across the pedestrian walkway near Shendam Road junction after evening rain.",
    daysAgo: 12,
    latitude: 8.4928,
    longitude: 8.5245,
    wardId: "ward-10",
    source: "browser_gps",
    reviewDecision: "valid",
    status: "in_progress",
    reviewNote: "Controlled test point — accepted for drainage mapping test.",
  },
  {
    referenceCode: "LFA-2026-0102",
    category: "flooding",
    description:
      "Heavy runoff pooling along the lower roadside culvert beside the market approach road, making access difficult for pedestrians.",
    daysAgo: 10,
    latitude: 8.4941,
    longitude: 8.5229,
    wardId: "ward-10",
    source: "manual_map",
    reviewDecision: "valid",
    status: "acknowledged",
  },
  {
    referenceCode: "LFA-2026-0103",
    category: "flooding",
    description:
      "Overflowing side gutter leaving muddy water along the entrance to the residential lane off Makama street.",
    daysAgo: 8,
    latitude: 8.4919,
    longitude: 8.5262,
    wardId: "ward-10",
    source: "browser_gps",
    reviewDecision: "valid",
    status: "submitted",
  },
  {
    referenceCode: "LFA-2026-0104",
    category: "flooding",
    description:
      "Stormwater collecting around the unpaved turning area near the old motor park drain after heavy downpour.",
    daysAgo: 6,
    latitude: 8.4952,
    longitude: 8.5214,
    wardId: "ward-07",
    source: "manual_map",
    reviewDecision: "valid",
    status: "in_progress",
  },

  // Infrastructure cluster along Jos Road / Bukan Sidi (accepted)
  {
    referenceCode: "LFA-2026-0105",
    category: "infrastructure",
    description:
      "Deep pothole cluster spanning the outer northbound lane near the Bukan Sidi commercial stretch slowing morning traffic.",
    daysAgo: 15,
    latitude: 8.5082,
    longitude: 8.5138,
    wardId: "ward-11",
    source: "browser_gps",
    reviewDecision: "valid",
    status: "acknowledged",
  },
  {
    referenceCode: "LFA-2026-0106",
    category: "infrastructure",
    description:
      "Damaged concrete culvert slab with exposed reinforcement edges crossing the feeder street off Jos Road.",
    daysAgo: 11,
    latitude: 8.5096,
    longitude: 8.5151,
    wardId: "ward-11",
    source: "manual_map",
    reviewDecision: "valid",
    status: "in_progress",
  },
  {
    referenceCode: "LFA-2026-0107",
    category: "infrastructure",
    description:
      "Non-functional solar streetlight poles along a 250-metre stretch near the roundabout affecting evening visibility.",
    daysAgo: 9,
    latitude: 8.5069,
    longitude: 8.5162,
    wardId: "ward-11",
    source: "browser_gps",
    reviewDecision: "valid",
    status: "resolved",
    reviewNote: "Controlled test record marked resolved to demonstrate status lifecycle.",
  },
  {
    referenceCode: "LFA-2026-0108",
    category: "infrastructure",
    description:
      "Cracked asphalt and shoulder erosion along the service road heading toward the state secretariat corridor.",
    daysAgo: 5,
    latitude: 8.5021,
    longitude: 8.5094,
    wardId: "ward-07",
    source: "manual_map",
    reviewDecision: "valid",
    status: "submitted",
  },

  // Public Health cluster near Tudun Gwandara & central market edge (accepted)
  {
    referenceCode: "LFA-2026-0109",
    category: "public_health",
    description:
      "Accumulated uncollected refuse spilling onto the edge of the residential walkway behind the corner stalls.",
    daysAgo: 14,
    latitude: 8.4876,
    longitude: 8.5112,
    wardId: "ward-08",
    source: "manual_map",
    reviewDecision: "valid",
    status: "acknowledged",
  },
  {
    referenceCode: "LFA-2026-0110",
    category: "public_health",
    description:
      "Stagnant wastewater puddle beside an obstructed gutter near the neighbourhood shops posing sanitation concern.",
    daysAgo: 7,
    latitude: 8.4888,
    longitude: 8.5127,
    wardId: "ward-08",
    source: "browser_gps",
    reviewDecision: "valid",
    status: "in_progress",
  },
  {
    referenceCode: "LFA-2026-0111",
    category: "public_health",
    description:
      "Overflowing communal waste skip awaiting collection near the Sabon Pegi access junction.",
    daysAgo: 4,
    latitude: 8.4864,
    longitude: 8.5144,
    wardId: "ward-08",
    source: "manual_map",
    reviewDecision: "valid",
    status: "submitted",
  },

  // Security non-emergency concerns along Doma Road & Shabu corridor (accepted)
  {
    referenceCode: "LFA-2026-0112",
    category: "security",
    description:
      "Unlit footpath between the bus stop and the residential blocks where commuters requested improved lighting and patrol visibility.",
    daysAgo: 13,
    latitude: 8.4979,
    longitude: 8.5015,
    wardId: "ward-13",
    source: "manual_map",
    reviewDecision: "valid",
    status: "acknowledged",
  },
  {
    referenceCode: "LFA-2026-0113",
    category: "security",
    description:
      "Broken perimeter fence panel opening onto an unused plot beside the evening pedestrian route off Doma Road.",
    daysAgo: 9,
    latitude: 8.4963,
    longitude: 8.5032,
    wardId: "ward-13",
    source: "browser_gps",
    reviewDecision: "valid",
    status: "submitted",
  },
  {
    referenceCode: "LFA-2026-0114",
    category: "security",
    description:
      "Vandalised pedestrian warning sign and dark corner near the Akurba road link junction.",
    daysAgo: 5,
    latitude: 8.5048,
    longitude: 8.5326,
    wardId: "ward-03",
    source: "manual_map",
    reviewDecision: "valid",
    status: "submitted",
  },

  // Intentional Pending Review & Duplicate-Flag Demo Pair
  {
    referenceCode: "LFA-2026-0115",
    category: "flooding",
    description:
      "Blocked concrete drainage channel causing standing water across the walkway near Shendam Road junction after rain.",
    daysAgo: 1,
    hoursOffset: 6,
    latitude: 8.4932,
    longitude: 8.5248,
    wardId: "ward-10",
    source: "browser_gps",
    reviewDecision: "pending_review",
    status: "submitted",
  },
  {
    referenceCode: "LFA-2026-0116",
    category: "flooding",
    description:
      "Standing water blocking the pedestrian walkway at Shendam Road junction because the concrete drainage channel is blocked.",
    daysAgo: 1,
    hoursOffset: 2,
    latitude: 8.4934,
    longitude: 8.5249,
    wardId: "ward-10",
    source: "manual_map",
    reviewDecision: "pending_review",
    status: "submitted",
  },
  {
    referenceCode: "LFA-2026-0117",
    category: "infrastructure",
    description:
      "Collapsed drain cover along the roadside near Tudun Gwandara primary junction creating a hazard for cyclists.",
    daysAgo: 0,
    hoursOffset: 5,
    latitude: 8.4892,
    longitude: 8.5174,
    wardId: "ward-08",
    source: "browser_gps",
    reviewDecision: "pending_review",
    status: "submitted",
  },

  // Previously reviewed Duplicate & Rejected examples (excluded from heatmap!)
  {
    referenceCode: "LFA-2026-0118",
    category: "infrastructure",
    description:
      "Same deep pothole cluster reported earlier along the northbound lane near the Bukan Sidi commercial area.",
    daysAgo: 14,
    latitude: 8.5084,
    longitude: 8.5140,
    wardId: "ward-11",
    source: "manual_map",
    reviewDecision: "duplicate",
    status: "submitted",
    reviewNote: "Matches LFA-2026-0105 in proximity, category, and description.",
  },
  {
    referenceCode: "LFA-2026-0119",
    category: "public_health",
    description:
      "Test submission placed outside Lafia boundary with insufficient detail for operational follow-up.",
    daysAgo: 16,
    latitude: 8.2100,
    longitude: 8.1500,
    wardId: null,
    source: "manual_map",
    reviewDecision: "rejected",
    status: "submitted",
    reviewNote: "Outside approximate Lafia LGA study extent.",
  },
];
