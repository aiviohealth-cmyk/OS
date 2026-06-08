// @ts-nocheck
"use client";

// This component is only ever loaded client-side via next/dynamic (ssr:false).
// It is the single place that imports react-leaflet to keep SSR clean.
import "leaflet/dist/leaflet.css";
import type { PlanningVisit } from "@/hooks/usePlanningBoard";
import type { RouteResult } from "@/lib/api/routing";
import L from "leaflet";
import { useMemo } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { MapRouteLayer } from "./MapRouteLayer";

// Fix Leaflet's default icon path issue in webpack/Next.js builds.
// Use self-hosted icons from /public/leaflet/ — unpkg.com is a US CDN and
// loading assets from it would send user IPs to a third-party (DSGVO violation).
(L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl = undefined;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "/leaflet/marker-icon-2x.png",
  iconUrl: "/leaflet/marker-icon.png",
  shadowUrl: "/leaflet/marker-shadow.png",
});

/** Returns a DivIcon with a numbered circle badge for stop sequence */
function numberedIcon(n: number, status?: "completed" | "active" | "critical" | "default") {
  const markerStatus = status ?? "default";
  return L.divIcon({
    className: "",
    html: `<div style="
      width:32px;height:32px;border-radius:50%;
      background:var(--map-marker-${markerStatus}-bg);color:var(--map-marker-${markerStatus}-text);
      display:flex;align-items:center;justify-content:center;
      font-size:13px;font-weight:700;font-family:system-ui,sans-serif;
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
      border:2px solid #fff;
    ">${n}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
}

interface LeafletMapProps {
  visits: PlanningVisit[];
  route?: RouteResult;
}

const DEFAULT_CENTER: [number, number] = [51.4, 7.5]; // NRW fallback
const DEFAULT_ZOOM = 12;

export default function LeafletMap({ visits, route }: LeafletMapProps) {
  const geoVisits = useMemo(
    () => visits.filter((v) => v.gpsLat != null && v.gpsLng != null),
    [visits]
  );

  const center: [number, number] =
    geoVisits.length > 0 ? [geoVisits[0]!.gpsLat!, geoVisits[0]!.gpsLng!] : DEFAULT_CENTER;

  return (
    <MapContainer
      center={center}
      zoom={DEFAULT_ZOOM}
      className="w-full h-full"
      style={{ minHeight: "200px" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {route && <MapRouteLayer route={route} autoFit />}

      {geoVisits.map((visit, i) => (
        <Marker
          key={visit.id}
          position={[visit.gpsLat!, visit.gpsLng!]}
          icon={numberedIcon(i + 1)}
          title={visit.patientName}
        />
      ))}
    </MapContainer>
  );
}
