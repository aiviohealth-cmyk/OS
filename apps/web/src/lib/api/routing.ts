const ORS_BASE = "https://api.openrouteservice.org/v2";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface RouteSegment {
  from: LatLng;
  to: LatLng;
  /** Polyline geometry as [lng, lat] coordinate pairs */
  geometry: [number, number][];
  /** Duration in seconds */
  durationSec: number;
  /** Distance in metres */
  distanceMetres: number;
}

export interface RouteResult {
  segments: RouteSegment[];
  /** Total driving duration across all segments, seconds */
  totalDurationSec: number;
  /** Total distance across all segments, metres */
  totalDistanceMetres: number;
}

/**
 * Fetch driving-time route between an ordered sequence of stops via ORS.
 * Requires NEXT_PUBLIC_ORS_API_KEY to be set in the environment.
 * Falls back to straight-line segments (geometry only, no real times) when
 * the key is missing so the map still renders in dev without a key.
 */
export async function fetchRoute(stops: LatLng[]): Promise<RouteResult> {
  if (stops.length < 2) {
    return { segments: [], totalDurationSec: 0, totalDistanceMetres: 0 };
  }

  const apiKey = process.env.NEXT_PUBLIC_ORS_API_KEY;
  if (!apiKey) {
    return buildStraightLineResult(stops);
  }

  const coordinates = stops.map((s) => [s.lng, s.lat]);

  const response = await fetch(`${ORS_BASE}/directions/driving-car/geojson`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: apiKey,
    },
    body: JSON.stringify({ coordinates }),
  });

  if (!response.ok) {
    console.error("ORS routing error", response.status, await response.text());
    return buildStraightLineResult(stops);
  }

  const geojson = await response.json();
  const feature = geojson.features?.[0];
  if (!feature) return buildStraightLineResult(stops);

  const coords: [number, number][] = feature.geometry.coordinates;
  const legs: Array<{
    duration: number;
    distance: number;
    steps: Array<{
      geometry: { coordinates: [number, number][] };
      duration: number;
      distance: number;
    }>;
  }> = feature.properties?.segments ?? [];

  let offset = 0;
  const segments: RouteSegment[] = [];

  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i];
    const to = stops[i + 1];
    // stops is verified to have length >= 2 above, so these are always defined
    if (!from || !to) continue;

    const leg = legs[i];
    const stepCount =
      leg?.steps?.reduce((n, s) => n + s.geometry.coordinates.length, 0) ?? 2;
    const legCoords = coords.slice(offset, offset + stepCount);
    offset += legCoords.length;

    const geometry: [number, number][] =
      legCoords.length >= 2
        ? legCoords
        : [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ];

    segments.push({
      from,
      to,
      geometry,
      durationSec: leg?.duration ?? 0,
      distanceMetres: leg?.distance ?? 0,
    });
  }

  const totalDurationSec = segments.reduce((n, s) => n + s.durationSec, 0);
  const totalDistanceMetres = segments.reduce(
    (n, s) => n + s.distanceMetres,
    0,
  );
  return { segments, totalDurationSec, totalDistanceMetres };
}

function buildStraightLineResult(stops: LatLng[]): RouteResult {
  const segments: RouteSegment[] = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const from = stops[i];
    const to = stops[i + 1];
    if (!from || !to) continue;
    segments.push({
      from,
      to,
      geometry: [
        [from.lng, from.lat],
        [to.lng, to.lat],
      ],
      durationSec: 0,
      distanceMetres: 0,
    });
  }
  return { segments, totalDurationSec: 0, totalDistanceMetres: 0 };
}

export function formatDuration(seconds: number): string {
  if (seconds === 0) return "–";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)} h ${mins % 60} min`;
}
