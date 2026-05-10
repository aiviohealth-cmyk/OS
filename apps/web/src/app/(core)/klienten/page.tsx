"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type StatusFilter = "all" | "active" | "interessent" | "37.3" | "archiv";
type KlientStatus = "active" | "interessent" | "37.3" | "archiv";
type Tab = "stammdaten" | "leistungsplanung" | "dokumente" | "pflegedoku";

interface Klient {
  id: string;
  vorname: string;
  nachname: string;
  geburtsdatum?: string;
  krankenkasse?: string;
  versicherungsnr?: string;
  pflegeGrad?: string;
  status: KlientStatus;
  adresse?: string;
  telefon?: string;
}

const DEMO_KLIENTEN: Klient[] = [
  {
    id: "1",
    vorname: "Erika",
    nachname: "Mustermann",
    geburtsdatum: "1945-03-12",
    krankenkasse: "AOK Bayern",
    versicherungsnr: "A123456789",
    pflegeGrad: "PG2",
    status: "active",
    adresse: "Musterstr. 1, 80331 München",
    telefon: "089 123456",
  },
  {
    id: "2",
    vorname: "Hans",
    nachname: "Schmidt",
    geburtsdatum: "1938-07-25",
    krankenkasse: "TK",
    versicherungsnr: "B987654321",
    pflegeGrad: "PG3",
    status: "active",
    adresse: "Hauptstr. 5, 80333 München",
    telefon: "089 654321",
  },
  {
    id: "3",
    vorname: "Maria",
    nachname: "Bauer",
    geburtsdatum: "1952-11-08",
    krankenkasse: "DAK",
    versicherungsnr: "C555444333",
    pflegeGrad: "PG1",
    status: "interessent",
    adresse: "Rosenstr. 12, 80538 München",
  },
  {
    id: "4",
    vorname: "Karl",
    nachname: "Weber",
    geburtsdatum: "1941-05-30",
    krankenkasse: "Barmer",
    versicherungsnr: "D111222333",
    pflegeGrad: "PG2",
    status: "37.3",
    adresse: "Bergstr. 7, 81667 München",
    telefon: "089 789012",
  },
  {
    id: "5",
    vorname: "Gertrud",
    nachname: "Fischer",
    geburtsdatum: "1936-02-14",
    krankenkasse: "AOK Bayern",
    versicherungsnr: "E777888999",
    pflegeGrad: "PG4",
    status: "archiv",
    adresse: "Gartenstr. 3, 80636 München",
  },
];

const FILTER_CHIPS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Alle" },
  { id: "active", label: "Aktiv" },
  { id: "interessent", label: "Interessenten" },
  { id: "37.3", label: "§ 37.3" },
  { id: "archiv", label: "Archiv" },
];

const PFLEGEGRADE = ["PG1", "PG2", "PG3", "PG4", "PG5"];

const TABS: { id: Tab; label: string }[] = [
  { id: "stammdaten", label: "Stammdaten" },
  { id: "leistungsplanung", label: "Leistungsplanung" },
  { id: "dokumente", label: "Dokumente" },
  { id: "pflegedoku", label: "Pflegedoku" },
];

export default function KlientenPage() {
  return (
    <Suspense>
      <KlientenContent />
    </Suspense>
  );
}

function KlientenContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeFilter = (searchParams.get("filter") as StatusFilter) ?? "all";
  const pgFilter = searchParams.get("pg") ?? "";

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showDrawer, setShowDrawer] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("stammdaten");

  function setFilter(f: StatusFilter) {
    const p = new URLSearchParams(searchParams.toString());
    if (f === "all") p.delete("filter");
    else p.set("filter", f);
    router.replace(`/klienten?${p.toString()}`);
  }

  function setPgFilter(pg: string) {
    const p = new URLSearchParams(searchParams.toString());
    if (pg) p.set("pg", pg);
    else p.delete("pg");
    router.replace(`/klienten?${p.toString()}`);
    setShowDrawer(false);
  }

  const filtered = DEMO_KLIENTEN.filter((k) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      k.vorname.toLowerCase().includes(q) ||
      k.nachname.toLowerCase().includes(q) ||
      k.krankenkasse?.toLowerCase().includes(q);
    const matchesStatus = activeFilter === "all" || k.status === activeFilter;
    const matchesPg = !pgFilter || k.pflegeGrad === pgFilter;
    return matchesSearch && matchesStatus && matchesPg;
  });

  const selected = DEMO_KLIENTEN.find((k) => k.id === selectedId) ?? null;

  return (
    <div className="flex h-full">
      {/* Left panel — hidden on mobile when detail is open */}
      <aside
        className={`${
          selected ? "hidden md:flex" : "flex"
        } flex-col w-full md:w-80 bg-white border-r border-gray-200 md:sticky md:top-0 md:h-[calc(100vh-56px)] shrink-0`}
      >
        {/* Panel header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shrink-0">
          <h1 className="text-base font-bold text-gray-900">Klienten</h1>
          <Link
            href="/klienten/neu"
            className="flex items-center gap-1 bg-blue-600 text-white text-sm font-semibold px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
            aria-label="Neuen Klienten anlegen"
          >
            <PlusIcon className="w-4 h-4" />
            Neu
          </Link>
        </div>

        {/* Search */}
        <div className="px-3 py-2 shrink-0">
          <div className="relative">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name oder Kasse suchen…"
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              aria-label="Klienten durchsuchen"
            />
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-1.5 px-3 pb-2 overflow-x-auto shrink-0">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setFilter(chip.id)}
              className={`flex-shrink-0 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                activeFilter === chip.id
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
              aria-pressed={activeFilter === chip.id}
            >
              {chip.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowDrawer(true)}
            className={`flex-shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
              pgFilter ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
            aria-label="Pflegegrad filtern"
          >
            <FilterIcon className="w-3 h-3" />
            {pgFilter || "PG"}
          </button>
        </div>

        {/* Count */}
        <p className="px-4 pb-1.5 text-xs text-gray-400 shrink-0">
          {filtered.length} {filtered.length === 1 ? "Klient" : "Klienten"}
        </p>

        {/* Scrollable list */}
        <ul className="flex-1 overflow-y-auto divide-y divide-gray-100">
          {filtered.length === 0 ? (
            <li className="px-4 py-12 text-center">
              <p className="text-sm text-gray-500">Keine Klienten gefunden</p>
            </li>
          ) : (
            filtered.map((k) => (
              <li key={k.id}>
                <KlientRow
                  klient={k}
                  selected={k.id === selectedId}
                  onClick={() => {
                    setSelectedId(k.id);
                    setActiveTab("stammdaten");
                  }}
                />
              </li>
            ))
          )}
        </ul>
      </aside>

      {/* Right panel — detail view */}
      <div className={`${selected ? "flex" : "hidden md:flex"} flex-1 flex-col bg-gray-50 min-h-0`}>
        {selected ? (
          <KlientDetail
            klient={selected}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onClose={() => setSelectedId(null)}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center px-8">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
              <PersonIcon className="w-7 h-7 text-gray-400" />
            </div>
            <p className="text-sm text-gray-500">Klienten auswählen um Details anzuzeigen</p>
          </div>
        )}
      </div>

      {/* Pflegegrad filter drawer */}
      {showDrawer && (
        <PflegegradDrawer
          value={pgFilter}
          onSelect={setPgFilter}
          onClose={() => setShowDrawer(false)}
        />
      )}
    </div>
  );
}

function KlientRow({
  klient,
  selected,
  onClick,
}: {
  klient: Klient;
  selected: boolean;
  onClick: () => void;
}) {
  const initials = `${klient.vorname[0]}${klient.nachname[0]}`.toUpperCase();
  const age = klient.geburtsdatum
    ? Math.floor((Date.now() - new Date(klient.geburtsdatum).getTime()) / 31_557_600_000)
    : null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
        selected ? "bg-blue-50" : "hover:bg-gray-50"
      }`}
      aria-pressed={selected}
    >
      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
        <span className="text-blue-700 font-bold text-sm">{initials}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={`font-semibold text-sm truncate ${selected ? "text-blue-700" : "text-gray-900"}`}
        >
          {klient.nachname}, {klient.vorname}
        </p>
        <p className="text-xs text-gray-500 truncate">
          {[age ? `${age} J.` : null, klient.pflegeGrad, klient.krankenkasse]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <StatusBadge status={klient.status} />
    </button>
  );
}

function StatusBadge({ status }: { status: KlientStatus }) {
  const styles: Record<KlientStatus, string> = {
    active: "bg-green-100 text-green-700",
    interessent: "bg-yellow-100 text-yellow-700",
    "37.3": "bg-purple-100 text-purple-700",
    archiv: "bg-gray-100 text-gray-500",
  };
  const labels: Record<KlientStatus, string> = {
    active: "Aktiv",
    interessent: "Interesse",
    "37.3": "§37.3",
    archiv: "Archiv",
  };
  return (
    <span
      className={`flex-shrink-0 text-xs font-medium px-1.5 py-0.5 rounded-full ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

function KlientDetail({
  klient,
  activeTab,
  onTabChange,
  onClose,
}: {
  klient: Klient;
  activeTab: Tab;
  onTabChange: (t: Tab) => void;
  onClose: () => void;
}) {
  const initials = `${klient.vorname[0]}${klient.nachname[0]}`.toUpperCase();

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Detail header */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="md:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
          aria-label="Zurück zur Liste"
        >
          <ChevronLeftIcon className="w-5 h-5" />
        </button>
        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
          <span className="text-blue-700 font-bold text-sm">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-gray-900 text-sm truncate">
            {klient.nachname}, {klient.vorname}
          </h2>
          <p className="text-xs text-gray-500 truncate">
            {[klient.pflegeGrad, klient.krankenkasse].filter(Boolean).join(" · ")}
          </p>
        </div>
        <StatusBadge status={klient.status} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-gray-200 bg-white shrink-0 overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`flex-shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
            aria-selected={activeTab === tab.id}
            role="tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "stammdaten" && <StammdatenTab klient={klient} />}
        {activeTab === "leistungsplanung" && <LeistungsplanungTab />}
        {activeTab === "dokumente" && <DokumenteTab />}
        {activeTab === "pflegedoku" && <PflegedokuTab />}
      </div>
    </div>
  );
}

function StammdatenTab({ klient }: { klient: Klient }) {
  const nfcSupported = typeof window !== "undefined" && "NDEFReader" in window;

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      {/* Personal data card */}
      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Persönliche Daten
          </h3>
        </div>
        <dl className="divide-y divide-gray-100">
          {klient.geburtsdatum && (
            <Row
              label="Geburtsdatum"
              value={new Date(klient.geburtsdatum).toLocaleDateString("de-DE")}
            />
          )}
          {klient.adresse && <Row label="Adresse" value={klient.adresse} />}
          {klient.telefon && <Row label="Telefon" value={klient.telefon} />}
          <Row label="Status">
            <StatusBadge status={klient.status} />
          </Row>
        </dl>
      </section>

      {/* Krankenkassenkarte — with NFC hint */}
      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Krankenkasse
          </h3>
          {klient.pflegeGrad && (
            <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
              {klient.pflegeGrad}
            </span>
          )}
        </div>
        <dl className="divide-y divide-gray-100">
          {klient.krankenkasse && <Row label="Kasse" value={klient.krankenkasse} />}
          {klient.versicherungsnr && <Row label="Vers.-Nr." value={klient.versicherungsnr} />}
        </dl>
        {/* NFC-Hinweis — halbtransparenter Streifen innerhalb der Karte */}
        <div
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium ${
            nfcSupported ? "bg-green-50/80 text-green-700" : "bg-amber-50/80 text-amber-700"
          }`}
          aria-live="polite"
        >
          <NfcIcon className="w-3.5 h-3.5 flex-shrink-0" />
          {nfcSupported ? (
            <span>NFC verfügbar — Karte einlesen möglich</span>
          ) : (
            <span>NFC nicht unterstützt auf diesem Gerät</span>
          )}
        </div>
      </section>
    </div>
  );
}

function Row({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-xs text-gray-500 shrink-0">{label}</dt>
      <dd className="text-sm text-gray-900 font-medium text-right truncate">{children ?? value}</dd>
    </div>
  );
}

function LeistungsplanungTab() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
        <CalendarIcon className="w-6 h-6 text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-700">Leistungsplanung</p>
      <p className="text-xs text-gray-400 max-w-xs">
        Budget, Kostenvoranschläge, Verträge und Leistungsnachweise werden hier verwaltet.
      </p>
    </div>
  );
}

function DokumenteTab() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
        <DocumentIcon className="w-6 h-6 text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-700">Dokumente</p>
      <p className="text-xs text-gray-400 max-w-xs">
        Alle Dokumente, Formulare und Nachweise für diesen Klienten.
      </p>
    </div>
  );
}

function PflegedokuTab() {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
        <ClipboardIcon className="w-6 h-6 text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-700">Pflegedokumentation</p>
      <p className="text-xs text-gray-400 max-w-xs">
        Besuchsberichte, Vitalwerte, Wundmanagement und Pflegeplanung.
      </p>
    </div>
  );
}

function PflegegradDrawer({
  value,
  onSelect,
  onClose,
}: {
  value: string;
  onSelect: (pg: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      {/* Backdrop */}
      <button
        type="button"
        className="fixed inset-0 bg-black/30 z-40"
        onClick={onClose}
        aria-label="Drawer schließen"
      />
      {/* Drawer panel */}
      <dialog
        open
        aria-label="Pflegegrad filtern"
        className="fixed bottom-0 left-0 right-0 m-0 md:m-auto md:top-auto md:bottom-auto md:inset-0 md:w-80 bg-white rounded-t-2xl md:rounded-2xl shadow-xl z-50 p-4 border-0"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-gray-900">Pflegegrad filtern</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            aria-label="Schließen"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelect("")}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              !value ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            Alle PG
          </button>
          {PFLEGEGRADE.map((pg) => (
            <button
              key={pg}
              type="button"
              onClick={() => onSelect(pg)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                value === pg
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              aria-pressed={value === pg}
            >
              {pg}
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}

// ─── Icons ───────────────────────────────────────────────────────────────────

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

function FilterIcon({ className }: { className?: string }) {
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
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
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
      <polyline points="15 18 9 12 15 6" />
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

function NfcIcon({ className }: { className?: string }) {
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
      <path d="M6 8.32a7.43 7.43 0 0 1 0 7.36" />
      <path d="M9.46 6.21a11.76 11.76 0 0 1 0 11.58" />
      <path d="M12.91 4.1a15.91 15.91 0 0 1 .01 15.8" />
      <path d="M16.37 2a20.16 20.16 0 0 1 0 20" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function CalendarIcon({ className }: { className?: string }) {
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
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function DocumentIcon({ className }: { className?: string }) {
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

function ClipboardIcon({ className }: { className?: string }) {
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
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    </svg>
  );
}
