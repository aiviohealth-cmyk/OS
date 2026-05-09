import React, { useState } from "react";

export interface LeistungskomplexItem {
  id: string;
  lkNumber: string;
  bezeichnung: string;
  punktwert?: number;
}

interface LKSelectProps {
  value: string | null;
  onChange: (lkId: string) => void;
  quickItems?: LeistungskomplexItem[];
  allItems?: LeistungskomplexItem[];
  label?: string;
  disabled?: boolean;
}

export function LKSelect({
  value,
  onChange,
  quickItems = [],
  allItems = [],
  label = "Leistungskomplex",
  disabled = false,
}: LKSelectProps) {
  const [showAll, setShowAll] = useState(false);

  const itemsToShow = showAll ? allItems : quickItems;

  return (
    <div>
      <p className="block text-sm font-medium text-gray-700 mb-2">{label}</p>

      {/* Grid of quick/frequent LKs */}
      <div className="grid grid-cols-2 gap-2 mb-2">
        {itemsToShow
          .slice(0, showAll ? allItems.length : quickItems.length)
          .map((lk) => (
            <button
              key={lk.id}
              type="button"
              onClick={() => onChange(lk.id)}
              disabled={disabled}
              className={`p-2 text-sm rounded border transition text-left ${
                value === lk.id
                  ? "bg-blue-500 text-white border-blue-600"
                  : "bg-gray-50 text-gray-900 border-gray-300 hover:bg-gray-100"
              } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              <div className="font-semibold">{lk.lkNumber}</div>
              <div className="text-xs line-clamp-1">{lk.bezeichnung}</div>
              {lk.punktwert && (
                <div className="text-xs opacity-75">{lk.punktwert} Pkt</div>
              )}
            </button>
          ))}
      </div>

      {/* Show/Hide all button */}
      {allItems.length > (quickItems.length || 5) && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="text-xs text-blue-600 hover:text-blue-800 font-medium"
        >
          {showAll ? "− Weniger anzeigen" : "+ Alle LK anzeigen"}
        </button>
      )}
    </div>
  );
}
