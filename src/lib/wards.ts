import { haversineDistanceMeters } from "./geo";

export interface LafiaWard {
  id: string;
  number: string;
  name: string;
  label: string;
  /**
   * Approximate reference centroid used strictly to offer a *best-effort
   * suggestion* when GPS/map coordinates are captured. Because official
   * government polygon boundaries are not loaded, users can always override
   * or pick a ward manually (PRD FR-14 & Appendix B).
   */
  approxLat: number;
  approxLng: number;
}

export const LAFIA_WARDS: LafiaWard[] = [
  {
    id: "ward-01",
    number: "01",
    name: "Adogi",
    label: "Adogi (Ward 01)",
    approxLat: 8.5112,
    approxLng: 8.6345,
  },
  {
    id: "ward-02",
    number: "02",
    name: "Agyaragun Tofa",
    label: "Agyaragun Tofa (Ward 02)",
    approxLat: 8.4310,
    approxLng: 8.5540,
  },
  {
    id: "ward-03",
    number: "03",
    name: "Bakin Rijiya / Akurba / Sarkin Pada",
    label: "Bakin Rijiya / Akurba / Sarkin Pada (Ward 03)",
    approxLat: 8.5048,
    approxLng: 8.5326,
  },
  {
    id: "ward-04",
    number: "04",
    name: "Arikya",
    label: "Arikya (Ward 04)",
    approxLat: 8.6180,
    approxLng: 8.6090,
  },
  {
    id: "ward-05",
    number: "05",
    name: "Assakio",
    label: "Assakio (Ward 05)",
    approxLat: 8.5841,
    approxLng: 8.8538,
  },
  {
    id: "ward-06",
    number: "06",
    name: "Ashigie",
    label: "Ashigie (Ward 06)",
    approxLat: 8.4580,
    approxLng: 8.6220,
  },
  {
    id: "ward-07",
    number: "07",
    name: "Chiroma",
    label: "Chiroma (Ward 07)",
    approxLat: 8.4966,
    approxLng: 8.5150,
  },
  {
    id: "ward-08",
    number: "08",
    name: "Gayam",
    label: "Gayam (Ward 08)",
    approxLat: 8.4876,
    approxLng: 8.5112,
  },
  {
    id: "ward-09",
    number: "09",
    name: "Keffin / Wambai",
    label: "Keffin / Wambai (Ward 09)",
    approxLat: 8.5620,
    approxLng: 8.5890,
  },
  {
    id: "ward-10",
    number: "10",
    name: "Makama",
    label: "Makama (Ward 10)",
    approxLat: 8.4928,
    approxLng: 8.5245,
  },
  {
    id: "ward-11",
    number: "11",
    name: "Shabu / Kwandere",
    label: "Shabu / Kwandere (Ward 11)",
    approxLat: 8.5082,
    approxLng: 8.5138,
  },
  {
    id: "ward-12",
    number: "12",
    name: "Wakwa",
    label: "Wakwa (Ward 12)",
    approxLat: 8.5320,
    approxLng: 8.4680,
  },
  {
    id: "ward-13",
    number: "13",
    name: "Zanwa",
    label: "Zanwa (Ward 13)",
    approxLat: 8.4979,
    approxLng: 8.5015,
  },
];

export const LAFIA_WARD_MAP = new Map<string, LafiaWard>(
  LAFIA_WARDS.map((w) => [w.id, w])
);

export function getWardById(wardId: string | null | undefined): LafiaWard | null {
  if (!wardId) return null;
  return LAFIA_WARD_MAP.get(wardId) ?? null;
}

/**
 * Best-effort ward suggestion based on proximity to approximate reference
 * points. Returns `null` if coordinates are more than `maxDistanceMeters`
 * (default 8 km) from any reference point so users pick manually from the list.
 */
export function suggestNearestWard(
  lat: number,
  lng: number,
  maxDistanceMeters = 12000
): LafiaWard | null {
  let closest: LafiaWard | null = null;
  let minDist = Infinity;

  for (const ward of LAFIA_WARDS) {
    const dist = haversineDistanceMeters(
      lat,
      lng,
      ward.approxLat,
      ward.approxLng
    );
    if (dist < minDist) {
      minDist = dist;
      closest = ward;
    }
  }

  return closest && minDist <= maxDistanceMeters ? closest : null;
}
