"use client";

import { useState } from "react";
import Link from "next/link";

interface Klient {
  id: string;
  vorname: string;
  nachname: string;
  geburtsdatum?: string;
  krankenkasse?: string;
  pflegeGrad?: string;
  status: "active" | "inactive";
}

// Placeholder data — will be replaced by API fetch once backend endpoint exists
const DEMO_KLIENTEN: Klient[] = [
  {
    id: "1",
    vorname: "Erika",
    nachname: "Mustermann",
    geburtsdatum: "1945-03-12",
    krankenkasse: "AOK Bayern",
    pflegeGrad: "PG2",
    status: "active",
  },
  {
    id: "2",
    vorname: "Hans",
    nachname: "Schmidt",
    geburtsdatum: "1938-07-25",
    krankenkasse: "TK",
    pflegeGrad: "PG3",
    status: "active",
  },
];

export default function KlientenPage() {
  const [search, setSearch] = useState("");
  const [klienten] = useState<Klient[]>(DEMO_KLIENTEN);

  const filtered = klienten.filter((k: Klient) => {
    const q = search.toLowerCase();
    return (
      k.vorname.toLowerCase().includes(q) ||
      k.nachname.toLowerCase().includes(q)
    );
  });

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center justify-between sticky top-0 z-10">
        <h1 className="text-lg font-bold text-gray-900">Klienten</h1>
        <Link
          href="/klienten/neu"
          className="flex items-center gap-1.5 bg-blue-600 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm active:scale-95 transition-transform focus:outline-none focus:ring-2 focus:ring-blue-400"
          aria-label="Neuen Klienten anlegen"
        >
          <PlusIcon className="w-4 h-4" />
          Neuer Klient
        </Link>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4 flex flex-col gap-4">
        {/* Search */}
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name suchen…"
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-label="Klienten durchsuchen"
          />
        </div>

        {/* Count */}
        <p className="text-xs text-gray-400 font-medium">
          {filtered.length} {filtered.length === 1 ? "Klient" : "Klienten"}
        </p>

        {/* List */}
        {filtered.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <ul className="flex flex-col gap-2">
            {filtered.map((k: Klient) => (
              <li key={k.id}>
                <KlientCard klient={k} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

function KlientCard({ klient }: { klient: Klient }) {
  const initials = `${klient.vorname[0]}${klient.nachname[0]}`.toUpperCase();
  const age = klient.geburtsdatum
    ? Math.floor(
        (Date.now() - new Date(klient.geburtsdatum).getTime()) / 31_557_600_000,
      )
    : null;

  return (
    <Link
      href={`/klienten/${klient.id}`}
      className="flex items-center gap-4 bg-white rounded-2xl p-4 border border-gray-100 shadow-sm active:scale-98 transition-all focus:outline-none focus:ring-2 focus:ring-blue-400"
    >
      <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
        <span className="text-blue-700 font-bold text-base">{initials}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate">
          {klient.nachname}, {klient.vorname}
        </p>
        <p className="text-sm text-gray-500 truncate">
          {[age ? `${age} J.` : null, klient.krankenkasse, klient.pflegeGrad]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <ChevronRightIcon className="w-5 h-5 text-gray-300 flex-shrink-0" />
    </Link>
  );
}

function EmptyState({ search }: { search: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center">
        <PersonIcon className="w-7 h-7 text-gray-400" />
      </div>
      {search ? (
        <p className="text-gray-500 text-sm">
          Kein Klient gefunden für „{search}"
        </p>
      ) : (
        <>
          <p className="text-gray-500 text-sm">Noch keine Klienten angelegt</p>
          <Link
            href="/klienten/neu"
            className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl active:scale-95 transition-transform text-sm"
          >
            Ersten Klienten anlegen
          </Link>
        </>
      )}
    </div>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function PersonIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
