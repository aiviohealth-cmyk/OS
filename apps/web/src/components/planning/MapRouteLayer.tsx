"use client";

import { useEffect } from "react";
import { Polyline, Tooltip, useMap } from "react-leaflet";
import type { RouteResult } from "@/lib/api/routing";
import { formatDuration } from "@/lib/api/routing";

interface MapRouteLayerProps {
  route: RouteResult;
  /** Fit map bounds to the full route after render */
  autoFit?: boolean;
}

/**
 * Renders driving-time polylines between tour stops.
 * Each segment gets a tooltip with travel duration.
 * Must be rendered inside a <MapContainer>.
 */
export function MapRouteLayer({ route, autoFit = true }: MapRouteLayerProps) {
  const map = useMap();

  useEffect(() => {
    if (!autoFit || route.segments.length === 0) return;
    const allCoords = route.segments.flatMap((s) =>
      s.geometry.map(([lng, lat]) => [lat, lng] as [number, number]),
    );
    if (allCoords.length > 0) {
      map.fitBounds(allCoords, { padding: [48, 48] });
    }
  }, [map, route, autoFit]);

  return (
    <>
      {route.segments.map((seg, i) => {
        const positions = seg.geometry.map(
          ([lng, lat]) => [lat, lng] as [number, number],
        );
        return (
          <Polyline
            // biome-ignore lint/suspicious/noArrayIndexKey: route segments have no stable id; index is safe here since order never changes mid-render
            key={i}
            positions={positions}
            pathOptions={{ color: "#1a5f7a", weight: 4, opacity: 0.8 }}
          >
            {seg.durationSec > 0 && (
              <Tooltip sticky direction="center" permanent={false}>
                {formatDuration(seg.durationSec)}
              </Tooltip>
            )}
          </Polyline>
        );
      })}
    </>
  );
}
