/**
 * Geographic helpers for Lafia Metropolis / Lafia LGA, Nasarawa State, Nigeria.
 *
 * NOTE (PRD FR-13, FR-14 & Appendix B):
 * We use an approximate study bounding box covering Lafia LGA for prototype
 * coordinate validation. Because an official government ward boundary dataset
 * has NOT been loaded into the prototype, administrative area assignment is
 * explicitly retained as unverified (`administrativeAreaId: null`).
 */

export const LAFIA_CENTER: [number, number] = [8.4966, 8.5167];
export const LAFIA_DEFAULT_ZOOM = 13;

export const LAFIA_STUDY_BOUNDS = {
  minLat: 8.28,
  maxLat: 8.80,
  minLng: 8.28,
  maxLng: 8.95,
  label: "Approximate Lafia LGA study extent (prototype bounding box)",
} as const;

export const LAFIA_STUDY_RECTANGLE: [[number, number], [number, number]] = [
  [LAFIA_STUDY_BOUNDS.minLat, LAFIA_STUDY_BOUNDS.minLng],
  [LAFIA_STUDY_BOUNDS.maxLat, LAFIA_STUDY_BOUNDS.maxLng],
];

export const UNVERIFIED_AREA_NOTE =
  "Unverified ward — coordinates retained (no official ward boundary dataset loaded)";

export function isValidCoordinatePair(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function isWithinLafiaStudyBoundary(lat: number, lng: number): boolean {
  if (!isValidCoordinatePair(lat, lng)) return false;
  return (
    lat >= LAFIA_STUDY_BOUNDS.minLat &&
    lat <= LAFIA_STUDY_BOUNDS.maxLat &&
    lng >= LAFIA_STUDY_BOUNDS.minLng &&
    lng <= LAFIA_STUDY_BOUNDS.maxLng
  );
}

/**
 * Computes great-circle distance between two WGS84 coordinates in meters
 * using the Haversine formula.
 */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000; // Earth mean radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
