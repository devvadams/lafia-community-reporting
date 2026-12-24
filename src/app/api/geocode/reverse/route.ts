import { NextRequest, NextResponse } from "next/server";
import { isValidCoordinatePair } from "@/lib/geo";

interface NominatimAddress {
  amenity?: string;
  building?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  quarter?: string;
  village?: string;
  town?: string;
  city?: string;
  county?: string;
  state_district?: string;
  state?: string;
  country?: string;
  postcode?: string;
}

interface NominatimResponse {
  display_name?: string;
  address?: NominatimAddress;
}

function buildSpelledOutLabel(data: NominatimResponse): string | null {
  const a = data.address;
  if (a) {
    const parts: string[] = [];
    const pushUnique = (val?: string) => {
      const clean = val?.trim();
      if (!clean) return;
      if (!parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
        parts.push(clean);
      }
    };

    pushUnique(a.amenity || a.building);
    pushUnique(a.road);
    pushUnique(a.neighbourhood || a.quarter || a.suburb);
    pushUnique(a.village || a.town || a.city);
    pushUnique(a.county);
    pushUnique(a.state);
    pushUnique(a.country);

    if (parts.length > 0) {
      return parts.join(", ");
    }
  }

  return data.display_name?.trim() || null;
}

/**
 * Reverse-geocodes WGS84 coordinates into a human-readable street/area/town/state
 * label via OpenStreetMap Nominatim (free, matches the Leaflet OSM basemap).
 * Results are rounded to 4 decimals (~11 m) for cache efficiency and privacy.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));

  if (!isValidCoordinatePair(lat, lng)) {
    return NextResponse.json(
      { error: "Valid latitude and longitude are required." },
      { status: 400 }
    );
  }

  const roundedLat = lat.toFixed(4);
  const roundedLng = lng.toFixed(4);
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    roundedLat
  )}&lon=${encodeURIComponent(roundedLng)}&zoom=18&addressdetails=1&accept-language=en`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "LafiaCivicReport/1.0 (https://lafia-community-reporting.vercel.app)",
        Accept: "application/json",
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { label: null, displayName: null, address: null },
        { status: 200 }
      );
    }

    const data = (await res.json()) as NominatimResponse;
    const label = buildSpelledOutLabel(data);

    return NextResponse.json(
      {
        label,
        displayName: data.display_name ?? label,
        address: data.address ?? null,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=3600, s-maxage=3600",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { label: null, displayName: null, address: null },
      { status: 200 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
