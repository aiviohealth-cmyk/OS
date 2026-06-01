"use client";

import React from "react";

interface BiographieHeroProps {
  vorname: string;
  nachname: string;
  geburtsdatum?: string;
  zitat?: string;
  pflegeGrad?: string;
  adresse?: string;
  onClick?: () => void;
}

export function BiographieHero({
  vorname,
  nachname,
  geburtsdatum,
  zitat,
  pflegeGrad,
  adresse,
  onClick,
}: BiographieHeroProps) {
  const age = geburtsdatum
    ? Math.floor((Date.now() - new Date(geburtsdatum).getTime()) / 31_557_600_000)
    : null;

  const initials = `${vorname[0]}${nachname[0]}`.toUpperCase();

  return (
    <div className="bg-gradient-to-r from-[var(--brand-ink)] to-[var(--brand-slate)] text-white rounded-lg p-4 mb-4 shadow-lg">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
          <span className="text-2xl font-bold">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-bold truncate">
            {vorname} {nachname}
          </h2>
          <p className="text-gray-100 text-sm">
            {[age ? `${age} Jahre` : null, pflegeGrad].filter(Boolean).join(" · ")}
          </p>
          {zitat && <p className="text-gray-50 text-xs italic mt-2 line-clamp-2">"{zitat}"</p>}
        </div>
        {onClick && (
          <button
            type="button"
            onClick={onClick}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
            aria-label="Zur vollständigen Biographie"
          >
            Biographie
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
