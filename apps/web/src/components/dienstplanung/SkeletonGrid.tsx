"use client";

const ROWS = Array(8).fill(null);
const COLS = Array(7).fill(null);

export function SkeletonGrid() {
  return (
    <div className="space-y-3">
      {ROWS.map((_, rowIndex) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton grid rows, order never changes
        <div key={`row-${rowIndex}`} className="flex gap-2">
          {COLS.map((_, colIndex) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: Static skeleton grid cells, order never changes
              key={`row-${rowIndex}-col-${colIndex}`}
              className="flex-1 h-12 bg-gray-200 rounded animate-pulse"
              style={{ minWidth: "60px" }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
