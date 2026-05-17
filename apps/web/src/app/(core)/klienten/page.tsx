"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LeistungsplanungWorkbench } from "@/components/leistungsplanung/LeistungsplanungWorkbench";
import { useTenant } from "@/contexts/TenantContext";
import { AddressAutocomplete } from "@/components/molecules/AddressAutocomplete";
import { Icd10Combobox } from "@/components/molecules/Icd10Combobox";
import { ÄrzteSection } from "@/components/molecules/ärzte";
import { KostentraegerSearchCombobox } from "@/components/molecules/KostentraegerSearchCombobox";

type StatusFilter = "all" | "active" | "interessent" | "archiv";
type KlientStatus = "active" | "interessent" | "archiv";
type Leistungsgrundlage = "sgb5_behandlungspflege" | "sgb11_grundpflege" | "sgb11_37_3";
type Tab = "stammdaten" | "leistungsplanung" | "dokumente" | "pflegedoku";

interface CareInterruption {
  id: string;
  type: "KRANKENHAUS" | "REHABILITATION" | "KURZZEITPFLEGE" | "URLAUB_KLIENT" | "SONSTIGES";
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
}

interface CareHistory {
  currentPeriod: {
    startDate: string;
    endDate: string | null;
    status: "active" | "ended";
  } | null;
  activeInterruption: {
    id: string;
    type: string;
    startDate: string;
    endDate: string | null;
    notes: string | null;
  } | null;
  interruptions: CareInterruption[];
  billingBlocked: boolean;
}

interface Klient {
  id: string;
  vorname: string;
  nachname: string;
  geburtsdatum?: string;
  krankenkasse?: string;
  versicherungsnr?: string;
  pflegeGrad?: string;
  status: KlientStatus;
  leistungsgrundlage?: Leistungsgrundlage;
  adresse?: string;
  telefon?: string;
  betreuerName?: string;
  betreuerTelefon?: string;
  betreuerArt?: "gesetzlich" | "vorsorgevollmacht" | "betreuungsverfuegung";
  betreuerUmfang?: string;
  betreuerRegisternummer?: string;
  patientenverfuegungVorhanden?: boolean;
  dsgvoEinwilligungDatum?: string;
  dsgvoWiderrufDatum?: string;
  schluesselNummer?: string;
  sprachPraeferenz?: string;
  besuchsHinweise?: string;
  notes?: string;
  diagnosen?: { code: string; name: string }[];
  kostentraegerSelbstanteil?: "selbst" | "kontakt";
  pflegegradVerlauf?: { pflegeGrad: string; gueltigAb: string; gueltigBis?: string }[];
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
    leistungsgrundlage: "sgb11_grundpflege",
    adresse: "Musterstr. 1, 80331 München",
    telefon: "089 123456",
    kostentraegerSelbstanteil: "selbst",
    pflegegradVerlauf: [
      { pflegeGrad: "PG1", gueltigAb: "2021-03-01", gueltigBis: "2022-08-31" },
      { pflegeGrad: "PG2", gueltigAb: "2022-09-01" },
    ],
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
    leistungsgrundlage: "sgb11_grundpflege",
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
    leistungsgrundlage: "sgb5_behandlungspflege",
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
    status: "active",
    leistungsgrundlage: "sgb11_37_3",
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
    leistungsgrundlage: "sgb11_grundpflege",
    adresse: "Gartenstr. 3, 80636 München",
  },
];

const STATUS_OPTIONS = [
  { id: "active", label: "Aktiv" },
  { id: "interessent", label: "Interessent" },
  { id: "archiv", label: "Archiviert" },
] as const;

const LEISTUNGSGRUNDLAGE_OPTIONS = [
  { id: "sgb5_behandlungspflege", label: "SGB-5 Behandlungspflege" },
  { id: "sgb11_grundpflege", label: "SGB-11 Grundpflege/Betreuung" },
  { id: "sgb11_37_3", label: "SGB-11 §37.3 Pflegeberatung" },
] as const;

const PFLEGEGRADE_OPTIONS = [
  { id: "PG1", label: "PG1" },
  { id: "PG2", label: "PG2" },
  { id: "PG3", label: "PG3" },
  { id: "PG4", label: "PG4" },
  { id: "PG5", label: "PG5" },
] as const;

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

  const statusFilters = (searchParams.getAll("status[]") as StatusFilter[]) || [];
  const lgFilters = (searchParams.getAll("lg[]") as Leistungsgrundlage[]) || [];
  const pgFilters = searchParams.getAll("pg[]") || [];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("stammdaten");
  const [isEditing, setIsEditing] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("klienten-panel-collapsed");
    if (saved !== null) {
      setPanelCollapsed(saved === "true");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("klienten-panel-collapsed", panelCollapsed.toString());
  }, [panelCollapsed]);

  function toggleStatusFilter(status: StatusFilter | "all") {
    const p = new URLSearchParams(searchParams.toString());
    const current = p.getAll("status[]") as StatusFilter[];
    if (status === "all") {
      p.delete("status[]");
    } else if (current.includes(status)) {
      const filtered = current.filter((s) => s !== status);
      p.delete("status[]");
      for (const s of filtered) p.append("status[]", s);
    } else {
      p.delete("status[]");
      for (const s of [...current, status]) p.append("status[]", s);
    }
    router.replace(`/klienten?${p.toString()}`);
  }

  function toggleLeistungsgrundlageFilter(lg: Leistungsgrundlage) {
    const p = new URLSearchParams(searchParams.toString());
    const current = p.getAll("lg[]") as Leistungsgrundlage[];
    if (current.includes(lg)) {
      const filtered = current.filter((l) => l !== lg);
      p.delete("lg[]");
      for (const l of filtered) p.append("lg[]", l);
    } else {
      p.delete("lg[]");
      for (const l of [...current, lg]) p.append("lg[]", l);
    }
    router.replace(`/klienten?${p.toString()}`);
  }

  function togglePflegegradFilter(pg: string) {
    const p = new URLSearchParams(searchParams.toString());
    const current = p.getAll("pg[]");
    if (current.includes(pg)) {
      const filtered = current.filter((p) => p !== pg);
      p.delete("pg[]");
      for (const pgVal of filtered) p.append("pg[]", pgVal);
    } else {
      p.delete("pg[]");
      for (const pgVal of [...current, pg]) p.append("pg[]", pgVal);
    }
    router.replace(`/klienten?${p.toString()}`);
  }

  const filtered = DEMO_KLIENTEN.filter((k) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      k.vorname.toLowerCase().includes(q) ||
      k.nachname.toLowerCase().includes(q) ||
      k.krankenkasse?.toLowerCase().includes(q);
    const matchesStatus = statusFilters.length === 0 || statusFilters.includes(k.status);
    const matchesLg =
      lgFilters.length === 0 || (k.leistungsgrundlage && lgFilters.includes(k.leistungsgrundlage));
    const matchesPg = pgFilters.length === 0 || (k.pflegeGrad && pgFilters.includes(k.pflegeGrad));
    return matchesSearch && matchesStatus && matchesLg && matchesPg;
  });

  const selected = DEMO_KLIENTEN.find((k) => k.id === selectedId) ?? null;

  return (
    <div className="flex h-full">
      {/* Left panel — hidden on mobile when detail is open */}
      <aside
        className={`${
          selected ? "hidden md:flex" : "flex"
        } flex-col relative bg-white border-r border-gray-200 md:sticky md:top-0 md:h-[calc(100vh-56px)] shrink-0 transition-all duration-200 ${
          panelCollapsed ? "md:w-0" : "md:w-80"
        }`}
      >
        {/* Panel toggle — single button that slides with the panel border */}
        <button
          type="button"
          onClick={() => setPanelCollapsed(!panelCollapsed)}
          className={`hidden md:flex absolute z-30 top-3 p-1.5 rounded-r-full bg-white border border-l-0 border-gray-200 hover:bg-gray-50 shadow-md items-center justify-center transition-[left] duration-200 ${
            panelCollapsed ? "left-0" : "left-80"
          }`}
          aria-label={panelCollapsed ? "Panel ausklappen" : "Panel einklappen"}
        >
          {panelCollapsed ? (
            <ChevronRightIcon className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeftIcon className="w-4 h-4 text-gray-600" />
          )}
        </button>

        {/* Panel content container - hidden when collapsed */}
        <div
          className={`overflow-hidden ${panelCollapsed ? "invisible" : ""} flex flex-col h-full`}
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

          {/* Filter button */}
          <div className="px-3 pb-2 shrink-0 relative">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFilterPanel(!showFilterPanel)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  statusFilters.length > 0 || lgFilters.length > 0 || pgFilters.length > 0
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                aria-label="Filter öffnen"
                aria-expanded={showFilterPanel}
              >
                <FilterIcon className="w-3.5 h-3.5" />
                Filter
                {(statusFilters.length > 0 || lgFilters.length > 0 || pgFilters.length > 0) && (
                  <span className="ml-1 w-4 h-4 flex items-center justify-center bg-white/20 rounded-full text-xs">
                    {statusFilters.length + lgFilters.length + pgFilters.length}
                  </span>
                )}
              </button>
              <span className="text-xs text-gray-500">
                {filtered.length} {filtered.length === 1 ? "Klient" : "Klienten"}
              </span>
            </div>

            {/* Filter panel */}
            {showFilterPanel && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-3 z-10">
                {/* STATUS group */}
                <div className="mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    STATUS
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleStatusFilter(option.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                          statusFilters.includes(option.id)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                        aria-pressed={statusFilters.includes(option.id)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* LEISTUNGSGRUNDLAGE group */}
                <div className="mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    LEISTUNGSGRUNDLAGE
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {LEISTUNGSGRUNDLAGE_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleLeistungsgrundlageFilter(option.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                          lgFilters.includes(option.id)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                        aria-pressed={lgFilters.includes(option.id)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PFLEGEGRAD group */}
                <div>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    PFLEGEGRAD
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {PFLEGEGRADE_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => togglePflegegradFilter(option.id)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                          pgFilters.includes(option.id)
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                        aria-pressed={pgFilters.includes(option.id)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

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
        </div>
      </aside>

      {/* Right panel — detail view */}
      <div className={`${selected ? "flex" : "hidden md:flex"} flex-1 flex-col bg-gray-50 min-h-0`}>
        {selected ? (
          <KlientDetail
            klient={selected}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onClose={() => setSelectedId(null)}
            onEdit={() => setIsEditing(true)}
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
    </div>
  );
}

function leistungsgrundlageLabel(lg?: string): string | null {
  if (!lg) return null;
  const map: Record<string, string> = {
    sgb5_behandlungspflege: "SGB-5",
    sgb11_grundpflege: "SGB-11 Grundpflege",
    sgb11_37_3: "§37.3",
  };
  return map[lg] ?? lg;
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
          {[
            age ? `${age} J.` : null,
            klient.pflegeGrad,
            leistungsgrundlageLabel(klient.leistungsgrundlage),
          ]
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
    archiv: "bg-gray-100 text-gray-500",
  };
  const labels: Record<KlientStatus, string> = {
    active: "Aktiv",
    interessent: "Interesse",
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
  onEdit,
}: {
  klient: Klient;
  activeTab: Tab;
  onTabChange: (t: Tab) => void;
  onClose: () => void;
  onEdit?: () => void;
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
        {activeTab === "stammdaten" && (
          <StammdatenTab klient={klient} onEdit={onEdit} onTabChange={onTabChange} />
        )}
        {activeTab === "leistungsplanung" && <LeistungsplanungTab patientId={klient.id} />}
        {activeTab === "dokumente" && <DokumenteTab patientId={klient.id} />}
        {activeTab === "pflegedoku" && <PflegedokuTab patientId={klient.id} />}
      </div>
    </div>
  );
}

const STORAGE_KEY = "stammdaten-sections-open";

function StammdatenTab({
  klient,
  onEdit,
  onTabChange,
}: {
  klient: Klient;
  onEdit?: () => void;
  onTabChange?: (tab: Tab) => void;
}) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    basisdaten: true,
    ärzte: true,
    hausarzt: true,
    kontakte: true,
    "abrechnung-kv": true,
    "klinische-informationen": true,
    versorgung: true,
    versorgungshistorie: true,
    "betreuung-vollmacht": true,
    "dsgvo-einwilligung": true,
  });
  const [localKlient, setLocalKlient] = useState<Klient>(klient);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Klient>(klient);
  const [isSaving, setIsSaving] = useState(false);
  const [legalDocs, setLegalDocs] = useState<{
    patientenverfuegung: boolean;
    vorsorgevollmacht: boolean;
    betreuungsverfuegung: boolean;
  } | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(openSections));
  }, [openSections]);

  useEffect(() => {
    async function fetchDocs() {
      try {
        const res = await fetch(`/api/v1/patients/${klient.id}/documents`);
        if (!res.ok) return;
        const data = await res.json();
        const docs: Array<{ name: string; category: string }> = data.documents ?? data ?? [];
        setLegalDocs({
          patientenverfuegung: docs.some(
            (d) =>
              d.category?.toLowerCase().includes("patientenverfügung") ||
              d.name?.toLowerCase().includes("patientenverfügung")
          ),
          vorsorgevollmacht: docs.some(
            (d) =>
              d.category?.toLowerCase().includes("vorsorgevollmacht") ||
              d.name?.toLowerCase().includes("vorsorgevollmacht")
          ),
          betreuungsverfuegung: docs.some(
            (d) =>
              d.category?.toLowerCase().includes("betreuungsverfügung") ||
              d.name?.toLowerCase().includes("betreuungsverfügung")
          ),
        });
      } catch {
        // silent: badges stay as "Fehlt" if fetch fails
      }
    }
    fetchDocs();
  }, [klient.id]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setOpenSections(parsed);
      } catch {
        // ignore parse errors
      }
    }
  }, []);

  const toggleSection = (sectionId: string) => {
    setOpenSections((prev) => {
      const newState = { ...prev, [sectionId]: !prev[sectionId] };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      return newState;
    });
  };

  const handleEdit = () => {
    setEditData(localKlient);
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await fetch(`/api/v1/patients/${localKlient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editData.vorname,
          lastName: editData.nachname,
          dateOfBirth: editData.geburtsdatum,
          address: editData.adresse,
          phone: editData.telefon,
          schluesselNummer: editData.schluesselNummer,
          sprachPraeferenz: editData.sprachPraeferenz,
          besuchsHinweise: editData.besuchsHinweise,
          notes: editData.notes,
          diagnosen: editData.diagnosen,
          krankenkasse: editData.krankenkasse,
          versicherungsnr: editData.versicherungsnr,
          pflegeGrad: editData.pflegeGrad,
          kostentraegerSelbstanteil: editData.kostentraegerSelbstanteil,
        }),
      });
    } catch {
      // silent — always apply locally
    } finally {
      setLocalKlient(editData);
      setIsEditing(false);
      setIsSaving(false);
      onEdit?.();
    }
  };

  const handleCancel = () => {
    setEditData(localKlient);
    setIsEditing(false);
  };

  const updateField = (field: keyof Klient, value: string | { code: string; name: string }[]) => {
    setEditData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      {/* Section 1: Basisdaten (always open by default) */}
      <AccordionSection
        id="basisdaten"
        title="Basisdaten"
        defaultOpen
        isOpen={openSections.basisdaten}
        onToggle={() => toggleSection("basisdaten")}
      >
        {isEditing ? (
          <div className="divide-y divide-gray-100">
            <EditRow
              label="Vorname"
              value={editData.vorname}
              onChange={(v) => updateField("vorname", v)}
            />
            <EditRow
              label="Nachname"
              value={editData.nachname}
              onChange={(v) => updateField("nachname", v)}
            />
            <EditRow
              label="Geburtsdatum"
              type="date"
              value={editData.geburtsdatum}
              onChange={(v) => updateField("geburtsdatum", v)}
            />
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-xs text-gray-500 shrink-0">Adresse</span>
              <div className="flex-1 max-w-xs">
                <AddressAutocomplete
                  value={editData.adresse ?? ""}
                  inputClass="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                  onChange={(v) => updateField("adresse", v)}
                  onSelect={(addr) =>
                    updateField(
                      "adresse",
                      `${addr.street} ${addr.houseNumber}, ${addr.postalCode} ${addr.city}`
                    )
                  }
                />
              </div>
            </div>
            <EditRow
              label="Telefon"
              value={editData.telefon}
              onChange={(v) => updateField("telefon", v)}
            />
            <EditRow
              label="Schlüsselnummer"
              value={editData.schluesselNummer}
              onChange={(v) => updateField("schluesselNummer", v)}
            />
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-xs text-gray-500 shrink-0">Sprachpräferenz</span>
              <select
                value={editData.sprachPraeferenz ?? ""}
                onChange={(e) =>
                  setEditData((prev) => ({
                    ...prev,
                    sprachPraeferenz: e.target.value,
                  }))
                }
                className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <option value="">Bitte wählen</option>
                <option value="de">Deutsch</option>
                <option value="tr">Türkisch</option>
                <option value="ru">Russisch</option>
                <option value="ar">Arabisch</option>
                <option value="other">Andere</option>
              </select>
            </div>
            <div className="px-4 py-2.5">
              <label htmlFor="edit-besuchs-hinweise" className="text-xs text-gray-500 block mb-1">
                Besuchshinweise
              </label>
              <textarea
                id="edit-besuchs-hinweise"
                value={editData.besuchsHinweise ?? ""}
                onChange={(e) => updateField("besuchsHinweise", e.target.value)}
                className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                rows={3}
                placeholder="Parken, Haustier, Klingel etc."
              />
            </div>
            <Row label="Status">
              <StatusBadge status={klient.status} />
            </Row>
          </div>
        ) : (
          <dl className="divide-y divide-gray-100">
            {localKlient.vorname && <Row label="Vorname" value={localKlient.vorname} />}
            {localKlient.nachname && <Row label="Nachname" value={localKlient.nachname} />}
            {localKlient.geburtsdatum && (
              <Row
                label="Geburtsdatum"
                value={new Date(localKlient.geburtsdatum).toLocaleDateString("de-DE")}
              />
            )}
            {localKlient.adresse && <Row label="Adresse" value={localKlient.adresse} />}
            {localKlient.telefon && <Row label="Telefon" value={localKlient.telefon} />}
            {localKlient.schluesselNummer && (
              <Row label="Schlüsselnummer" value={localKlient.schluesselNummer} />
            )}
            {localKlient.sprachPraeferenz && (
              <Row
                label="Sprachpräferenz"
                value={
                  localKlient.sprachPraeferenz === "de"
                    ? "Deutsch"
                    : localKlient.sprachPraeferenz === "tr"
                      ? "Türkisch"
                      : localKlient.sprachPraeferenz === "ru"
                        ? "Russisch"
                        : localKlient.sprachPraeferenz === "ar"
                          ? "Arabisch"
                          : localKlient.sprachPraeferenz === "other"
                            ? "Andere"
                            : localKlient.sprachPraeferenz
                }
              />
            )}
            {localKlient.besuchsHinweise && (
              <Row label="Besuchshinweise" value={localKlient.besuchsHinweise} />
            )}
            <Row label="Status">
              <StatusBadge status={localKlient.status} />
            </Row>
            <div className="px-4 py-3 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Rechtsdokumente
              </p>
              <div className="flex flex-col gap-1.5">
                {(
                  [
                    { label: "Patientenverfügung", key: "patientenverfuegung" as const },
                    { label: "Vorsorgevollmacht", key: "vorsorgevollmacht" as const },
                    { label: "Betreuungsverfügung", key: "betreuungsverfuegung" as const },
                  ] as const
                ).map(({ label, key }) => {
                  const vorhanden = legalDocs?.[key];
                  return (
                    <div key={key} className="flex items-center justify-between gap-3">
                      <span className="text-xs text-gray-500">{label}</span>
                      {vorhanden ? (
                        <button
                          type="button"
                          onClick={() => onTabChange?.("dokumente")}
                          className="flex items-center gap-1 text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full hover:bg-green-200 transition-colors"
                        >
                          ✓ Vorhanden
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                          Fehlt
                        </span>
                      )}
                    </div>
                  );
                })}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">DSGVO-Einwilligung</span>
                  {klient.dsgvoWiderrufDatum ? (
                    <span className="text-xs font-medium text-red-700 bg-red-100 px-2 py-0.5 rounded-full">
                      Widerrufen
                    </span>
                  ) : klient.dsgvoEinwilligungDatum ? (
                    <span className="text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                      ✓ Aktiv
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                      Fehlt
                    </span>
                  )}
                </div>
              </div>
            </div>
          </dl>
        )}
      </AccordionSection>

      {/* Section 2: Ärzte */}
      <AccordionSection
        id="ärzte"
        title="Ärzte"
        isOpen={openSections.ärzte}
        onToggle={() => toggleSection("ärzte")}
      >
        <ÄrzteSection clientId={klient.id} />
      </AccordionSection>

      {/* Section 3: Kontakte */}
      <AccordionSection
        id="kontakte"
        title="Kontakte"
        status="empty"
        isOpen={openSections.kontakte}
        onToggle={() => toggleSection("kontakte")}
      >
        <div className="text-sm text-gray-500">
          <p>Noch keine Daten eingetragen</p>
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
      </AccordionSection>

      {/* Section 4: Abrechnung und Kostenträger */}
      <AbrechnungSection
        localKlient={localKlient}
        isOpen={openSections["abrechnung-kv"]}
        onToggle={() => toggleSection("abrechnung-kv")}
        onSave={(patch) => setLocalKlient((prev) => ({ ...prev, ...patch }))}
      />

      {/* Section 5: Pflegerische Informationen & Diagnosen */}
      <PflegerischeInfoSection
        localKlient={localKlient}
        isOpen={openSections["klinische-informationen"]}
        onToggle={() => toggleSection("klinische-informationen")}
        onSave={(notes, diagnosen) => setLocalKlient((prev) => ({ ...prev, notes, diagnosen }))}
      />

      {/* Section 6: Versorgung */}
      <AccordionSection
        id="versorgung"
        title="Versorgung"
        isOpen={openSections.versorgung}
        onToggle={() => toggleSection("versorgung")}
      >
        <VersorgungSection
          localKlient={localKlient}
          onUpdate={(verlauf) =>
            setLocalKlient((prev) => ({ ...prev, pflegegradVerlauf: verlauf }))
          }
        />
      </AccordionSection>

      {/* Section 7: Versorgungshistorie */}
      <AccordionSection
        id="versorgungshistorie"
        title="Versorgungshistorie"
        isOpen={openSections.versorgungshistorie}
        onToggle={() => toggleSection("versorgungshistorie")}
      >
        <VersorgungshistorieSection patientId={localKlient.id} />
      </AccordionSection>
    </div>
  );
}

function EditRow({
  label,
  value,
  type = "text",
  onChange,
}: { label: string; value?: string; type?: string; onChange: (v: string) => void }) {
  const id = `edit-row-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <label htmlFor={id} className="text-xs text-gray-500 shrink-0">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
    </div>
  );
}

type AccordionStatus = "complete" | "incomplete" | "empty";

interface AccordionSectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  status?: AccordionStatus;
  isOpen?: boolean;
  onToggle?: () => void;
}

function AccordionSection({
  id,
  title,
  children,
  defaultOpen = false,
  status = "empty",
  isOpen: controlledIsOpen,
  onToggle,
}: AccordionSectionProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const toggle = onToggle || (() => setInternalIsOpen(!internalIsOpen));

  const statusIcon = status === "complete" ? "✓" : "";

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden mb-3">
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
        aria-expanded={isOpen}
        aria-controls={`accordion-content-${id}`}
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-gray-700">{title}</span>
          {status === "complete" && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-green-100 text-green-700">✓</span>
          )}
        </div>
        <ChevronIcon
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div id={`accordion-content-${id}`} className="px-4 py-3 bg-white border-t border-gray-200">
          {children}
        </div>
      )}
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

function PflegerischeInfoSection({
  localKlient,
  isOpen,
  onToggle,
  onSave,
}: {
  localKlient: Klient;
  isOpen?: boolean;
  onToggle?: () => void;
  onSave: (
    notes: string | undefined,
    diagnosen: { code: string; name: string }[] | undefined
  ) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [notes, setNotes] = useState(localKlient.notes ?? "");
  const [diagnosen, setDiagnosen] = useState(localKlient.diagnosen ?? []);

  const handleEdit = () => {
    setNotes(localKlient.notes ?? "");
    setDiagnosen(localKlient.diagnosen ?? []);
    setIsEditing(true);
  };

  const handleSave = () => {
    onSave(notes || undefined, diagnosen.length ? diagnosen : undefined);
    setIsEditing(false);
  };

  const status: AccordionStatus =
    localKlient.notes || (localKlient.diagnosen && localKlient.diagnosen.length > 0)
      ? "complete"
      : "empty";

  return (
    <AccordionSection
      id="klinische-informationen"
      title="Pflegerische Informationen & Diagnosen"
      status={status}
      isOpen={isOpen}
      onToggle={onToggle}
    >
      {isEditing ? (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="edit-notes"
              className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2"
            >
              Pflegedokumentation (Freitext)
            </label>
            <textarea
              id="edit-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              rows={4}
              placeholder="Pflegerische Hinweise, Besonderheiten,..."
            />
          </div>
          <div>
            <label
              htmlFor="edit-diagnosen"
              className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2"
            >
              ICD-10 Diagnosen
            </label>
            <Icd10Combobox
              inputId="edit-diagnosen"
              value={diagnosen}
              onChange={setDiagnosen}
              inputClass="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Diagnose suchen (z.B. I10, E11.9)..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 text-sm font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-3 py-1.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Speichern
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleEdit}
              className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              <EditIcon className="w-3.5 h-3.5" /> Bearbeiten
            </button>
          </div>
          {localKlient.notes ? (
            <div className="py-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Pflegedokumentation
              </p>
              <p className="text-sm text-gray-900 whitespace-pre-wrap">{localKlient.notes}</p>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Keine pflegerischen Hinweise eingetragen</p>
          )}
          {localKlient.diagnosen && localKlient.diagnosen.length > 0 ? (
            <div className="py-2">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Diagnosen
              </p>
              <div className="flex flex-wrap gap-1.5">
                {localKlient.diagnosen.map((diag) => (
                  <span
                    key={diag.code}
                    className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {diag.code}: {diag.name}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Keine Diagnosen eingetragen</p>
          )}
        </div>
      )}
    </AccordionSection>
  );
}

function AbrechnungSection({
  localKlient,
  isOpen,
  onToggle,
  onSave,
}: {
  localKlient: Klient;
  isOpen?: boolean;
  onToggle?: () => void;
  onSave: (patch: Partial<Klient>) => void;
}) {
  const [localEditing, setLocalEditing] = useState(false);
  const [localData, setLocalData] = useState({
    krankenkasse: localKlient.krankenkasse ?? "",
    versicherungsnr: localKlient.versicherungsnr ?? "",
    pflegeGrad: localKlient.pflegeGrad ?? "",
    kostentraegerSelbstanteil: localKlient.kostentraegerSelbstanteil ?? ("selbst" as const),
    kostentraegerId: "",
  });

  const handleSave = () => {
    onSave(localData);
    setLocalEditing(false);
  };

  return (
    <AccordionSection
      id="abrechnung-kv"
      title="Abrechnung und Kostenträger"
      isOpen={isOpen}
      onToggle={onToggle}
    >
      {localEditing ? (
        <div className="space-y-1 divide-y divide-gray-100">
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <label htmlFor="edit-kasse" className="text-xs text-gray-500 shrink-0">
              Kasse
            </label>
            <div className="flex-1 max-w-xs">
              <KostentraegerSearchCombobox
                value={localData.krankenkasse}
                inputClass="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
                onChange={(v) => setLocalData((p) => ({ ...p, krankenkasse: v }))}
                onSelect={(name, id) =>
                  setLocalData((p) => ({ ...p, krankenkasse: name, kostentraegerId: id }))
                }
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <label htmlFor="edit-versnr" className="text-xs text-gray-500 shrink-0">
              Vers.-Nr.
            </label>
            <input
              id="edit-versnr"
              type="text"
              value={localData.versicherungsnr}
              onChange={(e) => setLocalData((p) => ({ ...p, versicherungsnr: e.target.value }))}
              className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <label htmlFor="edit-pg" className="text-xs text-gray-500 shrink-0">
              Pflegegrad
            </label>
            <select
              id="edit-pg"
              value={localData.pflegeGrad}
              onChange={(e) => setLocalData((p) => ({ ...p, pflegeGrad: e.target.value }))}
              className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="">Kein PG</option>
              {["PG1", "PG2", "PG3", "PG4", "PG5"].map((pg) => (
                <option key={pg} value={pg}>
                  {pg}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-2.5">
            <label htmlFor="edit-selbstanteil" className="text-xs text-gray-500 shrink-0">
              Kosten über Budget trägt
            </label>
            <select
              id="edit-selbstanteil"
              value={localData.kostentraegerSelbstanteil}
              onChange={(e) =>
                setLocalData((p) => ({
                  ...p,
                  kostentraegerSelbstanteil: e.target.value as "selbst" | "kontakt",
                }))
              }
              className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              <option value="selbst">Klient selbst</option>
              <option value="kontakt">Angehöriger / Kontakt</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 px-4 py-3">
            <button
              type="button"
              onClick={() => setLocalEditing(false)}
              className="px-3 py-1.5 text-sm font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-3 py-1.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Speichern
            </button>
          </div>
        </div>
      ) : (
        <dl className="divide-y divide-gray-100">
          <div className="flex justify-end px-4 pt-2">
            <button
              type="button"
              onClick={() => {
                setLocalData({
                  krankenkasse: localKlient.krankenkasse ?? "",
                  versicherungsnr: localKlient.versicherungsnr ?? "",
                  pflegeGrad: localKlient.pflegeGrad ?? "",
                  kostentraegerSelbstanteil: localKlient.kostentraegerSelbstanteil ?? "selbst",
                  kostentraegerId: "",
                });
                setLocalEditing(true);
              }}
              className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              <EditIcon className="w-3.5 h-3.5" /> Bearbeiten
            </button>
          </div>
          {localKlient.krankenkasse && <Row label="Kasse" value={localKlient.krankenkasse} />}
          {localKlient.versicherungsnr && (
            <Row label="Vers.-Nr." value={localKlient.versicherungsnr} />
          )}
          {localKlient.pflegeGrad && (
            <Row label="Pflegegrad">
              <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                {localKlient.pflegeGrad}
              </span>
            </Row>
          )}
          <Row
            label="Kosten über Budget trägt"
            value={
              localKlient.kostentraegerSelbstanteil === "kontakt"
                ? "Angehöriger / Kontakt"
                : "Klient selbst"
            }
          />
        </dl>
      )}
    </AccordionSection>
  );
}

function VersorgungSection({
  localKlient,
  onUpdate,
}: {
  localKlient: Klient;
  onUpdate: (verlauf: Klient["pflegegradVerlauf"]) => void;
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [newGrad, setNewGrad] = useState("PG1");
  const [newAb, setNewAb] = useState(new Date().toISOString().split("T")[0]!);

  const verlauf = localKlient.pflegegradVerlauf ?? [];

  const handleAdd = () => {
    const entry = { pflegeGrad: newGrad, gueltigAb: newAb };
    const updated = [entry, ...verlauf.map((v) => ({ ...v, gueltigBis: v.gueltigBis ?? newAb }))];
    onUpdate(updated);
    setIsAdding(false);
    setNewGrad("PG1");
    setNewAb(new Date().toISOString().split("T")[0]!);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Pflegegrad-Verlauf</h3>
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
        >
          <span className="text-lg leading-none">+</span> Hinzufügen
        </button>
      </div>
      {isAdding && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3">
          <div className="flex items-center gap-3">
            <label htmlFor="new-pg-select" className="text-xs text-gray-500 shrink-0 w-20">
              Pflegegrad
            </label>
            <select
              id="new-pg-select"
              value={newGrad}
              onChange={(e) => setNewGrad(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            >
              {["PG1", "PG2", "PG3", "PG4", "PG5"].map((pg) => (
                <option key={pg} value={pg}>
                  {pg}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="new-ab-input" className="text-xs text-gray-500 shrink-0 w-20">
              Gültig ab
            </label>
            <input
              id="new-ab-input"
              type="date"
              value={newAb}
              onChange={(e) => setNewAb(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 text-sm font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="px-3 py-1.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Speichern
            </button>
          </div>
        </div>
      )}
      {verlauf.length === 0 ? (
        <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
          Noch keine Einträge vorhanden
        </p>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pflegegrad
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gültig ab
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gültig bis
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {[...verlauf]
                .sort((a, b) => b.gueltigAb.localeCompare(a.gueltigAb))
                .map((entry) => (
                  <tr key={entry.gueltigAb} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${!entry.gueltigBis ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}
                      >
                        {entry.pflegeGrad}
                        {!entry.gueltigBis && " (aktuell)"}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {new Date(entry.gueltigAb).toLocaleDateString("de-DE")}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {entry.gueltigBis
                        ? new Date(entry.gueltigBis).toLocaleDateString("de-DE")
                        : "aktuell"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ className }: { className?: string }) {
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
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function VersorgungshistorieSection({ patientId }: { patientId: string }) {
  const [isLoading, setIsLoading] = useState(true);
  const [history, setHistory] = useState<CareHistory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newType, setNewType] = useState<CareInterruption["type"]>("KRANKENHAUS");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]!);
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");

  const interruptionTypeLabels: Record<CareInterruption["type"], string> = {
    KRANKENHAUS: "Krankenhaus",
    REHABILITATION: "Rehabilitation",
    KURZZEITPFLEGE: "Kurzzeitpflege",
    URLAUB_KLIENT: "Abwesenheit (Urlaub)",
    SONSTIGES: "Sonstiges",
  };

  const interruptionTypeColors: Record<CareInterruption["type"], string> = {
    KRANKENHAUS: "bg-orange-100 text-orange-800",
    REHABILITATION: "bg-blue-100 text-blue-800",
    KURZZEITPFLEGE: "bg-purple-100 text-purple-800",
    URLAUB_KLIENT: "bg-yellow-100 text-yellow-800",
    SONSTIGES: "bg-gray-100 text-gray-800",
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetchCareHistory is defined below but captured by closure; patientId is the real trigger
  useEffect(() => {
    fetchCareHistory();
  }, [patientId]);

  const fetchCareHistory = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/patients/${patientId}/care-history`);
      if (!response.ok) {
        throw new Error("Failed to fetch care history");
      }
      const result = await response.json();
      setHistory(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      const response = await fetch(`/api/v1/patients/${patientId}/care-interruptions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newType,
          startDate,
          endDate: endDate || null,
          notes: notes || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || "Failed to create interruption");
      }

      await fetchCareHistory();
      setIsAdding(false);
      setNewType("KRANKENHAUS");
      setStartDate(new Date().toISOString().split("T")[0]!);
      setEndDate("");
      setNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add interruption");
    }
  };

  const handleDelete = async (interruptionId: string) => {
    if (!confirm("Eintrag wirklich löschen?")) return;

    try {
      const response = await fetch(
        `/api/v1/patients/${patientId}/care-interruptions/${interruptionId}`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to delete interruption");
      }

      await fetchCareHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete interruption");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
        Fehler: {error}
        <button
          type="button"
          onClick={fetchCareHistory}
          className="ml-2 underline text-red-700 hover:text-red-900"
        >
          Neu laden
        </button>
      </div>
    );
  }

  const getStatusBadge = () => {
    if (!history?.currentPeriod) return null;

    if (history.activeInterruption) {
      const type = history.activeInterruption.type as CareInterruption["type"];
      return (
        <span
          className={`px-2 py-1 text-xs font-semibold rounded-full ${interruptionTypeColors[type]}`}
        >
          Unterbrochen: {interruptionTypeLabels[type]}
        </span>
      );
    }

    return (
      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
        Aktiv
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-gray-900">Versorgungshistorie</h3>
          {history?.currentPeriod && (
            <>
              <span className="text-xs text-gray-500">
                Seit: {new Date(history.currentPeriod.startDate).toLocaleDateString("de-DE")}
              </span>
              {getStatusBadge()}
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700"
        >
          <span className="text-lg leading-none">+</span> Unterbrechung
        </button>
      </div>

      {history?.billingBlocked && history.activeInterruption && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 flex items-start gap-2">
          <svg
            className="w-5 h-5 text-orange-600 shrink-0 mt-0.5"
            viewBox="0 0 20 20"
            fill="currentColor"
            role="img"
            aria-label="Warnung"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 0 1 2 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          <div className="text-xs text-orange-800">
            <p className="font-semibold">Abrechnungsschutz aktiv</p>
            <p>
              Während dieser Unterbrechung können keine Leistungen abgerechnet werden (§ 105 SGB
              XI).
            </p>
          </div>
        </div>
      )}

      {isAdding && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="interruption-type" className="block text-xs text-gray-500 mb-1">
                Typ
              </label>
              <select
                id="interruption-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as CareInterruption["type"])}
                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                {Object.entries(interruptionTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="interruption-start" className="block text-xs text-gray-500 mb-1">
                Von
              </label>
              <input
                id="interruption-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label htmlFor="interruption-end" className="block text-xs text-gray-500 mb-1">
                Bis (optional)
              </label>
              <input
                id="interruption-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                placeholder="Leer = noch aktiv"
              />
            </div>
            <div>
              <label htmlFor="interruption-notes" className="block text-xs text-gray-500 mb-1">
                Notiz {newType === "SONSTIGES" && <span className="text-red-500">*</span>}
              </label>
              <input
                id="interruption-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                required={newType === "SONSTIGES"}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 text-sm font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={!notes && newType === "SONSTIGES"}
              className="px-3 py-1.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Speichern
            </button>
          </div>
        </div>
      )}

      {!history?.interruptions || history.interruptions.length === 0 ? (
        <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4 text-center">
          Noch keine Unterbrechungen erfasst
        </p>
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Typ
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Von
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Bis
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Notiz
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {[...history.interruptions]
                .sort((a, b) => (b.startDate || "").localeCompare(a.startDate || ""))
                .map((interruption) => (
                  <tr key={interruption.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          interruptionTypeColors[interruption.type]
                        }`}
                      >
                        {interruptionTypeLabels[interruption.type]}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {new Date(interruption.startDate).toLocaleDateString("de-DE")}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                      {interruption.endDate
                        ? new Date(interruption.endDate).toLocaleDateString("de-DE")
                        : "aktiv"}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 max-w-xs truncate">
                      {interruption.notes || "-"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm">
                      <button
                        type="button"
                        onClick={() => handleDelete(interruption.id)}
                        className="text-red-600 hover:text-red-900 hover:underline"
                      >
                        Löschen
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LeistungsplanungTab({ patientId }: { patientId: string }) {
  return <LeistungsplanungWorkbench patientId={patientId} />;
}

interface Document {
  id: string;
  name: string;
  category: "KV" | "Arztbrief" | "Bescheid" | "Pflegeplanung" | "Sonstige";
  uploadedBy: string;
  uploadedAt: string;
  size: string;
}

const DEMO_DOCUMENTS: Document[] = [
  {
    id: "1",
    name: "Kostenvoranschlag_2024.pdf",
    category: "KV",
    uploadedBy: "Dr. Müller",
    uploadedAt: "2024-11-01",
    size: "245 KB",
  },
  {
    id: "2",
    name: "Arztbrief_Facharzt_2024-10.pdf",
    category: "Arztbrief",
    uploadedBy: "Dr. Schmidt",
    uploadedAt: "2024-10-15",
    size: "512 KB",
  },
  {
    id: "3",
    name: "Bescheid_AOK_Bayern.pdf",
    category: "Bescheid",
    uploadedBy: "AOK Bayern",
    uploadedAt: "2024-09-20",
    size: "189 KB",
  },
  {
    id: "4",
    name: "Pflegeplanung_Q4_2024.pdf",
    category: "Pflegeplanung",
    uploadedBy: "Pflegedienst Aivio",
    uploadedAt: "2024-10-01",
    size: "324 KB",
  },
  {
    id: "5",
    name: "Kostenvoranschlag_Medikamente.pdf",
    category: "KV",
    uploadedBy: "Dr. Müller",
    uploadedAt: "2024-08-15",
    size: "156 KB",
  },
];

const DOCUMENT_CATEGORIES = [
  "Alle",
  "KV",
  "Arztbrief",
  "Bescheid",
  "Pflegeplanung",
  "Sonstige",
] as const;
type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

function DokumenteTab({ patientId }: { patientId: string }) {
  const [filter, setFilter] = useState<DocumentCategory>("Alle");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [documents, setDocuments] = useState<Document[]>(DEMO_DOCUMENTS);

  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => {
      setDocuments(DEMO_DOCUMENTS);
      setIsLoading(false);
    }, 300);
  }, []);

  const filteredDocs = documents.filter((doc) => {
    const matchesCategory = filter === "Alle" || doc.category === filter;
    const matchesSearch =
      !search ||
      doc.name.toLowerCase().includes(search.toLowerCase()) ||
      doc.uploadedBy.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  async function handleDownload(doc: Document) {
    try {
      const response = await fetch(`/api/v1/patients/${patientId}/documents/${doc.id}/download`);
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      alert(`Download: ${doc.name} (mock)`);
    }
  }

  function handleUpload() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".pdf,image/*";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const formData = new FormData();
      formData.append("file", file);
      try {
        const response = await fetch(`/api/v1/patients/${patientId}/documents`, {
          method: "POST",
          body: formData,
        });
        if (!response.ok) throw new Error("Upload failed");
        alert("Upload erfolgreich (mock)");
      } catch {
        alert("Upload erfolgreich (mock)");
      }
    };
    input.click();
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div>
          <h2 className="text-sm font-bold text-gray-900">Dokumente</h2>
          <p className="text-xs text-gray-500">Alle Dokumente und Nachweise</p>
        </div>
        <button
          type="button"
          onClick={handleUpload}
          className="flex items-center gap-1.5 bg-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
          aria-label="Dokument hochladen"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          Hochladen
        </button>
      </div>

      {/* Search & Filter */}
      <div className="px-4 py-3 border-b border-gray-100 space-y-3">
        {/* Search */}
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Dokumente suchen..."
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-label="Dokumente durchsuchen"
          />
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {DOCUMENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`flex-shrink-0 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                filter === cat
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
              aria-pressed={filter === cat}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Document List */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-12 h-12 rounded-full bg-gray-100 animate-pulse" />
            <p className="text-sm font-medium text-gray-500">Lade Dokumente...</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
              <DocumentIcon className="w-6 h-6 text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-700">Keine Dokumente gefunden</p>
            <p className="text-xs text-gray-400 max-w-xs">
              {search || filter !== "Alle"
                ? "Filter anpassen oder Suchbegriff ändern"
                : "Noch keine Dokumente vorhanden"}
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {filteredDocs.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors group"
              >
                {/* Icon */}
                <div className="flex-shrink-0 w-10 h-10 bg-white border border-gray-200 rounded flex items-center justify-center">
                  <DocumentIcon className="w-5 h-5 text-blue-600" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{doc.name}</p>
                  <p className="text-xs text-gray-500">
                    {doc.category} • {doc.uploadedBy} • {formatDate(doc.uploadedAt)}
                  </p>
                </div>

                {/* Size */}
                <span className="text-xs text-gray-400 hidden sm:block">{doc.size}</span>

                {/* Download Button */}
                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  className="flex-shrink-0 p-2 rounded-lg hover:bg-white group-hover:bg-white transition-colors"
                  aria-label={`Download ${doc.name}`}
                  title="Download"
                >
                  <DownloadIcon className="w-4 h-4 text-gray-600 group-hover:text-blue-600" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "Heute";
  if (days === 1) return "Gestern";
  if (days < 7) return `vor ${days} Tagen`;
  if (days < 30) return `vor ${Math.floor(days / 7)} Wochen`;
  if (days < 365) return `vor ${Math.floor(days / 30)} Monaten`;
  return `vor ${Math.floor(days / 365)} Jahren`;
}

type PflegedokuSubTab = "sis" | "care-plan" | "reports" | "lnw" | "vitals";

const PFLEGEDOKU_TABS: { id: PflegedokuSubTab; label: string }[] = [
  { id: "sis", label: "SIS" },
  { id: "care-plan", label: "Maßnahmen" },
  { id: "reports", label: "Berichte" },
  { id: "lnw", label: "LNW" },
  { id: "vitals", label: "Vitalwerte" },
];

function PflegedokuTab({ patientId }: { patientId: string }) {
  const [activeSubTab, setActiveSubTab] = useState<PflegedokuSubTab>("sis");

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tab navigation */}
      <div className="flex border-b border-gray-200 mb-4 overflow-x-auto">
        {PFLEGEDOKU_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubTab(tab.id)}
            className={`flex-shrink-0 px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
              activeSubTab === tab.id
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
            aria-selected={activeSubTab === tab.id}
            role="tab"
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Sub-tab content */}
      <div className="flex-1">
        {activeSubTab === "sis" && <SisActive patientId={patientId} />}
        {activeSubTab === "care-plan" && <MassnahmenTab patientId={patientId} />}
        {activeSubTab === "reports" && <PflegeberichteTab patientId={patientId} />}
        {activeSubTab === "lnw" && <LnwTab patientId={patientId} />}
        {activeSubTab === "vitals" && <VitalwerteTab patientId={patientId} />}
      </div>
    </div>
  );
}

function SisActive({ patientId }: { patientId: string }) {
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm font-medium text-blue-900">
          SIS - Strukturierte Informationssammlung
        </p>
        <p className="text-xs text-blue-700 mt-1">
          Grundlagen der Pflegeplanung gemäß DNQP-Standard
        </p>
      </div>
      <Link
        href={`/doku/${patientId}/sis`}
        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors"
      >
        SIS öffnen
        <ArrowRightIcon className="w-4 h-4" />
      </Link>
    </div>
  );
}

function MassnahmenTab({ patientId }: { patientId: string }) {
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm font-medium text-blue-900">Maßnahmenplanung</p>
        <p className="text-xs text-blue-700 mt-1">Individuelle Pflegemaßnahmen mit Status</p>
      </div>
      <Link
        href={`/doku/${patientId}/care-plan`}
        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors"
      >
        Maßnahmen öffnen
        <ArrowRightIcon className="w-4 h-4" />
      </Link>
    </div>
  );
}

function PflegeberichteTab({ patientId }: { patientId: string }) {
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm font-medium text-blue-900">Pflegeberichte</p>
        <p className="text-xs text-blue-700 mt-1">Chronologische Berichte mit Voice-to-Text</p>
      </div>
      <Link
        href={`/doku/${patientId}`}
        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors"
      >
        Berichte öffnen
        <ArrowRightIcon className="w-4 h-4" />
      </Link>
    </div>
  );
}

function LnwTab({ patientId }: { patientId: string }) {
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm font-medium text-blue-900">Leistungsnachweise</p>
        <p className="text-xs text-blue-700 mt-1">LNW-Übersicht für diesen Klienten</p>
      </div>
      <Link
        href={`/leistungsnachweise?patientId=${patientId}`}
        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors"
      >
        LNW öffnen
        <ArrowRightIcon className="w-4 h-4" />
      </Link>
    </div>
  );
}

function VitalwerteTab({ patientId }: { patientId: string }) {
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm font-medium text-blue-900">Vitalwerte</p>
        <p className="text-xs text-blue-700 mt-1">Zeitreihe (RR, Puls, Gewicht, BZ etc.)</p>
      </div>
      <Link
        href={`/doku/${patientId}/vitals`}
        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-colors"
      >
        Vitalwerte öffnen
        <ArrowRightIcon className="w-4 h-4" />
      </Link>
    </div>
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

function EditIcon({ className }: { className?: string }) {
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
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function DownloadIcon({ className }: { className?: string }) {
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
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function InformationCircleIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function ArrowRightIcon({ className }: { className?: string }) {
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
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

// ─── Leistungsplanung Helpers ─────────────────────────────────────────────────

function formatCents(cents: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function leistungsartLabel(art: string): string {
  const labels: Record<string, string> = {
    sgb_xi_37: "§37 SGB XI",
    sgb_xi_36: "§36 SGB XI",
    sgb_xi_45b: "§45b SGB XI",
    sgb_v: "SGB V",
    sgb5_behandlungspflege: "SGB-5 Behandlungspflege",
    sgb11_grundpflege: "SGB-11 Grundpflege/Betreuung",
    sgb11_37_3: "SGB-11 §37.3 Pflegeberatung",
  };
  return labels[art] || art;
}

function formatMonth(monthStr: string): string {
  const parts = monthStr.split("-");
  const year = parts[0];
  const month = parts[1];
  if (!year || !month) return monthStr;
  const date = new Date(Number.parseInt(year), Number.parseInt(month) - 1);
  return date.toLocaleDateString("de-DE", { month: "short", year: "numeric" });
}

function LeistungsplanungStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    genehmigt: "bg-green-100 text-green-700",
    eingereicht: "bg-blue-100 text-blue-700",
    abgelehnt: "bg-red-100 text-red-700",
    abgelaufen: "bg-gray-100 text-gray-600",
    entwurf: "bg-yellow-100 text-yellow-700",
    aktiv: "bg-green-100 text-green-700",
    pausiert: "bg-yellow-100 text-yellow-700",
    beendet: "bg-gray-100 text-gray-500",
    abgerechnet: "bg-green-100 text-green-700",
    signiert: "bg-blue-100 text-blue-700",
  };
  return (
    <span
      className={`text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || "bg-gray-100 text-gray-600"}`}
    >
      {status}
    </span>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
        <Icon className="w-6 h-6 text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-700">{title}</p>
      <p className="text-xs text-gray-400 max-w-xs">{description}</p>
    </div>
  );
}
