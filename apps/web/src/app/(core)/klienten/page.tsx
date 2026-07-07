"use client";

import { PflegedokuTab } from "@/components/kv/PflegedokuTab";
import { LeistungsplanungWorkbench } from "@/components/leistungsplanung/LeistungsplanungWorkbench";
import { Spinner } from "@/components/ui/Spinner";
import { AddressAutocomplete } from "@/components/molecules/AddressAutocomplete";
import { Icd10Combobox } from "@/components/molecules/Icd10Combobox";
import { KontakteSection } from "@/components/molecules/Kontakte";
import { Plus } from "lucide-react";
import { KostentraegerSearchCombobox } from "@/components/molecules/KostentraegerSearchCombobox";
import { LanguageMultiSelect } from "@/components/molecules/LanguageMultiSelect";
import { PflegegradVerlauf } from "@/components/molecules/PflegegradVerlauf";
import { ÄrzteSection } from "@/components/molecules/ärzte";
import { LANGUAGES } from "@/components/nutzerverwaltung/EditUserModal";
import { BiografieTab } from "@/components/dementia";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { StatusPill } from "@/components/ui/StatusPill";
import { EmptyState } from "@/components/ui/EmptyState";
import { apiClient } from "@/lib/api/client";
import { useDensity } from "@/contexts/DensityContext";
import { useTenant } from "@/contexts/TenantContext";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Toaster, toast } from "@/components/ui/Toaster";
import {
  Search,
  Users,
  AlertTriangle,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  User,
  X,
  Calendar,
  FileText,
  Clipboard,
  PenLine,
  ChevronDown,
  Info,
} from "lucide-react";

type StatusFilter = "all" | "active" | "interessent" | "archiv";
type KlientStatus = "active" | "interessent" | "archiv";
type Leistungsgrundlage = "sgb5_behandlungspflege" | "sgb11_grundpflege" | "sgb11_37_3";
type Tab =
  | "stammdaten"
  | "leistungsplanung"
  | "dokumente"
  | "pflegedoku"
  | "spezialisierungen"
  | "biografie";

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
  street?: string;
  houseNumber?: string;
  postalCode?: string;
  city?: string;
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
  spokenLanguages?: string[];
}

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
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
  { id: "spezialisierungen", label: "Spezialisierungen" },
  { id: "biografie", label: "Biografie" },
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
  const { density, isMobile } = useDensity();

  const statusFilters = (searchParams.getAll("status[]") as StatusFilter[]) || [];
  const lgFilters = (searchParams.getAll("lg[]") as Leistungsgrundlage[]) || [];
  const pgFilters = searchParams.getAll("pg[]") || [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>("stammdaten");
  const [isEditing, setIsEditing] = useState(false);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  const [klienten, setKlienten] = useState<Klient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("klienten-panel-collapsed");
    if (saved !== null) {
      setPanelCollapsed(saved === "true");
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("klienten-panel-collapsed", panelCollapsed.toString());
  }, [panelCollapsed]);

  useEffect(() => {
    async function fetchKlienten() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/v1/patients", { headers: getAuthHeaders() });
        if (!response.ok) {
          if (response.status === 401) {
            setError("Sitzung abgelaufen – bitte erneut anmelden");
            toast.error("Sitzung abgelaufen – bitte erneut anmelden");
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("session:expired"));
            }
            return;
          }
          throw new Error(`Failed to fetch patients: ${response.status}`);
        }
        const result = await response.json();
        const patients = result.data || result;
        const mapped = patients.map((p: any) => ({
          id: p.id,
          vorname: p.firstName || "",
          nachname: p.lastName || "",
          geburtsdatum: p.dateOfBirth,
          krankenkasse: p.kostentraegerName,
          versicherungsnr: p.versichertenNummer,
          pflegeGrad: p.pflegeGrad?.toUpperCase(),
          status: "active" as const,
          adresse: p.address
            ? `${p.address}, ${p.postalCode || ""} ${p.city || ""}`.trim()
            : undefined,
          street: p.street,
          houseNumber: p.houseNumber,
          postalCode: p.postalCode,
          city: p.city,
          telefon: p.phone,
          schluesselNummer: p.schluesselNummer,
          sprachPraeferenz: p.sprachPraeferenz,
          besuchsHinweise: p.besuchsHinweise,
          notes: p.notes,
          diagnosen: p.diagnosen,
          spokenLanguages: p.spokenLanguages,
          kostentraegerSelbstanteil:
            p.kostentraegerSelbstanteil === true
              ? "selbst"
              : p.kostentraegerSelbstanteil === false
                ? "kontakt"
                : undefined,
        }));
        setKlienten(mapped);
      } catch (error) {
        console.error("Error fetching patients:", error);
        setError("Klienten können nicht geladen werden");
        toast.error("Klienten können nicht geladen werden");
        setKlienten([]);
      } finally {
        setIsLoading(false);
      }
    }
    fetchKlienten();
  }, []);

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

  const filtered = klienten.filter((k) => {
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

  const selected = klienten.find((k) => k.id === selectedId) ?? null;

  return (
    <div className="flex h-full">
      {/* Left panel — hidden on mobile when detail is open */}
      <aside
        data-density={density}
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
          className={`hidden md:flex absolute z-10 top-1/2 -translate-y-1/2 p-1.5 rounded-r-full bg-white border border-l-0 border-gray-200 hover:bg-gray-50 shadow-md items-center justify-center transition-[left] duration-200 ${
            panelCollapsed ? "left-0" : "left-80"
          }`}
          aria-label={panelCollapsed ? "Panel einklappen" : "Panel ausklappen"}
        >
          {panelCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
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
              className="flex items-center gap-1 bg-[var(--brand-ink)] text-white text-xs font-semibold px-3 py-1.5 rounded-lg active:scale-95 transition-transform"
              aria-label="Neuen Klienten anlegen"
            >
              <Plus className="w-3.5 h-3.5" />
              Klient
            </Link>
          </div>

          {/* Search */}
          <div className="px-3 py-2 shrink-0">
            <div className="relative">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name oder Kasse suchen…"
                className="w-full pl-3 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
                    ? "bg-brand-ink text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                aria-label="Filter öffnen"
                aria-expanded={showFilterPanel}
              >
                <Filter className="w-3.5 h-3.5" />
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
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                          statusFilters.includes(option.id)
                            ? "bg-[var(--pill-active-bg)] text-[var(--brand-ink)] border-[var(--pill-active-border)] border-b-2"
                            : "bg-[var(--pill-inactive-bg)] text-[var(--brand-ink)] border-[var(--pill-inactive-border)] hover:bg-gray-200"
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
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                          lgFilters.includes(option.id)
                            ? "bg-[var(--pill-active-bg)] text-[var(--brand-ink)] border-[var(--pill-active-border)] border-b-2"
                            : "bg-[var(--pill-inactive-bg)] text-[var(--brand-ink)] border-[var(--pill-inactive-border)] hover:bg-gray-200"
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
                        className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors border ${
                          pgFilters.includes(option.id)
                            ? "bg-[var(--pill-active-bg)] text-[var(--brand-ink)] border-[var(--pill-active-border)] border-b-2"
                            : "bg-[var(--pill-inactive-bg)] text-[var(--brand-ink)] border-[var(--pill-inactive-border)] hover:bg-gray-200"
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
          <div className="flex-1 overflow-y-auto">
            <ul className="divide-y divide-gray-100">
              {isLoading ? (
                <li className="px-4 py-12 text-center">
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-ink" />
                  </div>
                  <p className="text-sm text-gray-500 mt-2">Lade Klienten...</p>
                </li>
              ) : error ? (
                <li className="px-4 py-12">
                  <div className="flex flex-col items-center justify-center gap-3 text-center">
                    <div className="w-14 h-14 rounded-full bg-warning-100 dark:bg-warning-900 flex items-center justify-center">
                      <AlertTriangle className="w-8 h-8 text-warning-800 dark:text-warning-200" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Fehler beim Laden</p>
                      <p className="text-sm text-gray-500 mt-1">{error}</p>
                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-brand-ink bg-brand-mist rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Erneut anmelden
                      </button>
                    </div>
                  </div>
                </li>
              ) : filtered.length === 0 ? (
                <li className="px-4 py-8">
                  <EmptyState
                    icon={search ? Search : Users}
                    title={
                      search
                        ? "Keine Klienten gefunden"
                        : klienten.length === 0
                          ? "Hier entstehen deine ersten Klient:innen"
                          : "Keine Klienten gefunden"
                    }
                    description={
                      search
                        ? "Versuche es mit einem anderen Suchbegriff oder setze die Filter zurück."
                        : klienten.length === 0
                          ? "Lege deinen ersten Klienten an und starte die Dokumentation."
                          : "Keine Klienten mit diesen Filtern vorhanden."
                    }
                    emptyStateType={
                      search
                        ? "filtered-empty"
                        : klienten.length === 0
                          ? "first-use"
                          : "filtered-empty"
                    }
                    action={
                      search ||
                      statusFilters.length > 0 ||
                      lgFilters.length > 0 ||
                      pgFilters.length > 0
                        ? {
                            label: "Filter zurücksetzen",
                            onClick: () => {
                              setSearch("");
                              router.replace("/klienten");
                            },
                          }
                        : klienten.length === 0
                          ? {
                              label: "Klient:in anlegen",
                              onClick: () => router.push("/klienten/neu"),
                            }
                          : undefined
                    }
                    filterPills={[
                      ...(search
                        ? [{ label: `Suche: ${search}`, onRemove: () => setSearch("") }]
                        : []),
                      ...statusFilters.map((s) => ({
                        label: `Status: ${s}`,
                        onRemove: () => {
                          const params = new URLSearchParams(searchParams.toString());
                          const updated = params.getAll("status[]").filter((v) => v !== s);
                          params.delete("status[]");
                          for (const v of updated) {
                            params.append("status[]", v);
                          }
                          router.replace(`/klienten?${params.toString()}`);
                        },
                      })),
                      ...lgFilters.map((lg) => ({
                        label: `LG: ${lg}`,
                        onRemove: () => {
                          const params = new URLSearchParams(searchParams.toString());
                          const updated = params.getAll("lg[]").filter((v) => v !== lg);
                          params.delete("lg[]");
                          for (const v of updated) {
                            params.append("lg[]", v);
                          }
                          router.replace(`/klienten?${params.toString()}`);
                        },
                      })),
                      ...pgFilters.map((pg) => ({
                        label: `PG: ${pg}`,
                        onRemove: () => {
                          const params = new URLSearchParams(searchParams.toString());
                          const updated = params.getAll("pg[]").filter((v) => v !== pg);
                          params.delete("pg[]");
                          for (const v of updated) {
                            params.append("pg[]", v);
                          }
                          router.replace(`/klienten?${params.toString()}`);
                        },
                      })),
                    ]}
                  />
                </li>
              ) : (
                filtered.map((k, i) => (
                  <li
                    key={k.id}
                    className="stagger-item"
                    style={{
                      animationDelay: `${Math.min(i, 7) * 40}ms`,
                    }}
                  >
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
              <User className="w-7 h-7 text-gray-400" />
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
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className={`w-full flex items-center gap-3 px-4 text-left transition-colors ${
        selected ? "bg-[var(--brand-mist)]" : "hover:bg-[var(--brand-mist)]"
      }`}
      style={{
        paddingBlock: "var(--row-padding-y, 10px)",
        minHeight: "var(--row-height, 40px)",
        backgroundColor: selected ? "var(--brand-mist)" : undefined,
      }}
      aria-pressed={selected}
    >
      <div className="w-10 h-10 rounded-full bg-[var(--brand-slate)] flex items-center justify-center flex-shrink-0">
        <span className="text-white font-bold text-sm">{initials}</span>
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={`font-semibold text-sm truncate ${selected ? "text-brand-ink" : "text-gray-900"}`}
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
      <StatusPill
        status={
          klient.status === "active"
            ? "active"
            : klient.status === "interessent"
              ? "draft"
              : "inactive"
        }
      />
    </button>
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
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="w-10 h-10 rounded-full bg-brand-ink flex items-center justify-center flex-shrink-0">
          <span className="text-white font-bold text-sm">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-gray-900 text-sm truncate">
            {klient.nachname}, {klient.vorname}
          </h2>
          <p className="text-xs text-gray-500 truncate">
            {[klient.pflegeGrad, klient.krankenkasse].filter(Boolean).join(" · ")}
          </p>
        </div>
        <StatusPill
          status={
            klient.status === "active"
              ? "active"
              : klient.status === "interessent"
                ? "draft"
                : "inactive"
          }
        />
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
                ? "border-brand-ink text-brand-ink"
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
        {activeTab === "leistungsplanung" && (
          <LeistungsplanungTab key={klient.id} patientId={klient.id} />
        )}
        {activeTab === "dokumente" && <DokumenteTabWrapper key={klient.id} patientId={klient.id} />}
        {activeTab === "pflegedoku" && (
          <PflegedokuTabWrapper key={klient.id} patientId={klient.id} />
        )}
        {activeTab === "spezialisierungen" && (
          <SpezialisierungenTabWrapper key={klient.id} patientId={klient.id} />
        )}
        {activeTab === "biografie" && <BiografieTabWrapper key={klient.id} patientId={klient.id} />}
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
    pflegegradhistorie: true,
    versorgungshistorie: true,
    "betreuung-vollmacht": true,
    "dsgvo-einwilligung": true,
  });
  const [kontakteAddTrigger, setKontakteAddTrigger] = useState(false);
  const [localKlient, setLocalKlient] = useState<Klient>(klient);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Klient>(klient);
  const [isSaving, setIsSaving] = useState(false);
  const [legalDocs, setLegalDocs] = useState<{
    patientenverfuegung: boolean;
    vorsorgevollmacht: boolean;
    betreuungsverfuegung: boolean;
  } | null>(null);
  const [ärzteAddTrigger, setÄrzteAddTrigger] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(openSections));
  }, [openSections]);

  useEffect(() => {
    async function fetchDocs() {
      try {
        const res = await fetch(`/api/v1/patients/${klient.id}/documents`, {
          headers: getAuthHeaders(),
        });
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
      } catch (error) {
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
      const result = await apiClient.patch<{ data: typeof localKlient }>(
        `/api/v1/patients/${localKlient.id}`,
        {
          firstName: editData.vorname ?? undefined,
          lastName: editData.nachname ?? undefined,
          dateOfBirth: editData.geburtsdatum ?? undefined,
          street: editData.street ?? undefined,
          houseNumber: editData.houseNumber ?? undefined,
          postalCode: editData.postalCode ?? undefined,
          city: editData.city ?? undefined,
          phone: editData.telefon ?? undefined,
          schluesselNummer: editData.schluesselNummer ?? undefined,
          sprachPraeferenz: editData.sprachPraeferenz ?? undefined,
          besuchsHinweise: editData.besuchsHinweise ?? undefined,
          notes: editData.notes ?? undefined,
          diagnosen: editData.diagnosen ?? undefined,
          spokenLanguages: editData.spokenLanguages ?? undefined,
        }
      );

      setLocalKlient(editData);
      setIsEditing(false);
      onEdit?.();
    } catch (error) {
      console.error("Failed to save patient:", error);
      toast.error(
        error instanceof Error ? error.message : "Speichern fehlgeschlagen. Bitte erneut versuchen."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditData(localKlient);
    setIsEditing(false);
  };

  const updateField = (
    field: keyof Klient,
    value: string | string[] | { code: string; name: string }[]
  ) => {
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
        actionButton={
          <button
            type="button"
            onClick={handleEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 min-h-[44px] min-w-[44px] justify-center"
            aria-label="Basisdaten bearbeiten"
          >
            <PenLine className="w-3.5 h-3.5" />
          </button>
        }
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
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-xs text-gray-500 shrink-0">Geburtsdatum</span>
              <div className="flex-1 max-w-xs">
                <OraiDatePicker
                  value={editData.geburtsdatum ? new Date(editData.geburtsdatum) : null}
                  onChange={(date) =>
                    updateField("geburtsdatum", date ? date.toISOString().split("T")[0]! : "")
                  }
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="text-xs text-gray-500 shrink-0">adresse</span>
              <div className="flex-1 max-w-xs">
                <AddressAutocomplete
                  value={editData.adresse ?? ""}
                  inputClass="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
                  onChange={(v) => updateField("adresse", v)}
                  onSelect={(addr) => {
                    setEditData((prev) => ({
                      ...prev,
                      adresse: `${addr.street} ${addr.houseNumber}, ${addr.postalCode} ${addr.city}`,
                      street: addr.street,
                      houseNumber: addr.houseNumber,
                      postalCode: addr.postalCode,
                      city: addr.city,
                    }));
                  }}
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
                className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              {/* biome-ignore lint/a11y/noLabelWithoutControl: custom multi-select component, not a native control */}
              <label className="text-xs text-gray-500 block mb-2">Gesprochene Sprachen</label>
              <LanguageMultiSelect
                value={editData.spokenLanguages ?? []}
                onChange={(langs) => updateField("spokenLanguages", langs)}
              />
            </div>
            <div className="px-4 py-2.5">
              <label htmlFor="edit-besuchs-hinweise" className="text-xs text-gray-500 block mb-1">
                Besuchshinweise
              </label>
              <textarea
                id="edit-besuchs-hinweise"
                value={editData.besuchsHinweise ?? ""}
                onChange={(e) => updateField("besuchsHinweise", e.target.value)}
                className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink"
                rows={3}
                placeholder="Parken, Haustier, Klingel etc."
              />
            </div>
            <Row label="Status">
              <StatusPill
                status={
                  klient.status === "active"
                    ? "active"
                    : klient.status === "interessent"
                      ? "draft"
                      : "inactive"
                }
              />
            </Row>
            <div className="flex justify-end gap-2 px-4 py-3 border-t border-gray-100">
              <button
                type="button"
                onClick={handleCancel}
                className="px-3 py-1.5 text-sm font-semibold bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="px-3 py-1.5 text-sm font-semibold bg-brand-ink text-white rounded-lg hover:bg-brand-ink disabled:opacity-50"
              >
                {isSaving ? "Speichern..." : "Speichern"}
              </button>
            </div>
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
            {localKlient.spokenLanguages && localKlient.spokenLanguages.length > 0 && (
              <Row
                label="Gesprochene Sprachen"
                value={localKlient.spokenLanguages
                  .map((v) => LANGUAGES.find((l) => l.value === v)?.label ?? v)
                  .join(", ")}
              />
            )}
            {localKlient.besuchsHinweise && (
              <Row label="Besuchshinweise" value={localKlient.besuchsHinweise} />
            )}
            <Row label="Status">
              <StatusPill
                status={
                  localKlient.status === "active"
                    ? "active"
                    : localKlient.status === "interessent"
                      ? "draft"
                      : "inactive"
                }
              />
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
                          className="flex items-center gap-1 text-[8pt] font-semibold text-success-800 bg-success-100 dark:bg-success-900 dark:text-success-200 px-2 py-0.5 rounded-[4mm] hover:bg-success-200 transition-colors"
                        >
                          ✓ Vorhanden
                        </button>
                      ) : (
                        <span className="text-[8pt] font-semibold text-warning-800 bg-warning-100 dark:bg-warning-900 dark:text-warning-200 px-2 py-0.5 rounded-[4mm]">
                          Fehlt
                        </span>
                      )}
                    </div>
                  );
                })}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-gray-500">DSGVO-Einwilligung</span>
                  {klient.dsgvoWiderrufDatum ? (
                    <span className="text-[8pt] font-semibold text-danger-800 bg-danger-100 dark:bg-danger-900 dark:text-danger-200 px-2 py-0.5 rounded-[4mm]">
                      Widerrufen
                    </span>
                  ) : klient.dsgvoEinwilligungDatum ? (
                    <span className="text-[8pt] font-semibold text-success-800 bg-success-100 dark:bg-success-900 dark:text-success-200 px-2 py-0.5 rounded-[4mm]">
                      ✓ Aktiv
                    </span>
                  ) : (
                    <span className="text-[8pt] font-semibold text-warning-800 bg-warning-100 dark:bg-warning-900 dark:text-warning-200 px-2 py-0.5 rounded-[4mm]">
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
        actionButton={
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setÄrzteAddTrigger(true);
            }}
            className="flex items-center justify-center gap-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px]"
            aria-label="Arzt hinzufügen"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      >
        <ÄrzteSection
          clientId={klient.id}
          addTrigger={ärzteAddTrigger}
          onAddTriggered={() => setÄrzteAddTrigger(false)}
        />
      </AccordionSection>

      {/* Section 3: Kontakte */}
      <AccordionSection
        id="kontakte"
        title="Kontakte"
        status="empty"
        isOpen={openSections.kontakte}
        onToggle={() => toggleSection("kontakte")}
        actionButton={
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setKontakteAddTrigger(true);
            }}
            className="flex items-center justify-center gap-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px]"
            aria-label="Kontakt hinzufügen"
          >
            <Plus className="w-5 h-5" />
          </button>
        }
      >
        <KontakteSection
          patientId={klient.id}
          addTrigger={kontakteAddTrigger}
          onAddTriggered={() => setKontakteAddTrigger(false)}
        />
      </AccordionSection>

      {/* Section 4: Abrechnung und Kostenträger */}
      <AbrechnungSection
        patientId={localKlient.id}
        localKlient={localKlient}
        isOpen={openSections["abrechnung-kv"]}
        onToggle={() => toggleSection("abrechnung-kv")}
        onSave={(patch) => setLocalKlient((prev) => ({ ...prev, ...patch }))}
      />

      {/* Section 5: Pflegerische Informationen & Diagnosen */}
      <PflegerischeInfoSection
        patientId={localKlient.id}
        localKlient={localKlient}
        isOpen={openSections["klinische-informationen"]}
        onToggle={() => toggleSection("klinische-informationen")}
        onSave={(notes, diagnosen) => setLocalKlient((prev) => ({ ...prev, notes, diagnosen }))}
      />

      {/* Section 6: Pflegegradhistorie */}
      <AccordionSection
        id="pflegegradhistorie"
        title="Pflegegradhistorie"
        isOpen={openSections.pflegegradhistorie}
        onToggle={() => toggleSection("pflegegradhistorie")}
      >
        <PflegegradVerlauf patientId={klient.id} />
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
}: {
  label: string;
  value?: string;
  type?: string;
  onChange: (v: string) => void;
}) {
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
        className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
  actionButton?: React.ReactNode;
}

function AccordionSection({
  id,
  title,
  children,
  defaultOpen = false,
  status = "empty",
  isOpen: controlledIsOpen,
  onToggle,
  actionButton,
}: AccordionSectionProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(defaultOpen);
  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;
  const toggle = onToggle || (() => setInternalIsOpen(!internalIsOpen));

  const statusIcon = status === "complete" ? "✓" : "";

  return (
    <div className="border border-gray-200 rounded-lg overflow-visible mb-3 w-full max-w-full">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-50 gap-2 w-full overflow-hidden">
        <button
          type="button"
          onClick={toggle}
          className="flex-1 min-w-0 flex items-center gap-2 text-left"
          aria-expanded={isOpen}
          aria-controls={`accordion-content-${id}`}
        >
          <span className="text-sm font-semibold text-gray-700 truncate">{title}</span>
          {status === "complete" && (
            <span className="text-[8pt] font-semibold px-2 py-0.5 rounded-[4mm] bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200 shrink-0">
              ✓
            </span>
          )}
        </button>
        {actionButton && (
          <div
            className="shrink-0 flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.stopPropagation();
              }
            }}
            role="presentation"
          >
            {actionButton}
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          className="shrink-0"
          aria-label={isOpen ? "Abschnitt schließen" : "Abschnitt öffnen"}
        >
          <ChevronDown
            className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>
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
  patientId,
  localKlient,
  isOpen,
  onToggle,
  onSave,
}: {
  patientId: string;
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
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleEdit = () => {
    setNotes(localKlient.notes ?? "");
    setDiagnosen(localKlient.diagnosen ?? []);
    setSaveError(null);
    setIsEditing(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const response = await fetch(`/api/v1/patients/${patientId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({
          notes: notes || undefined,
          diagnosen: diagnosen.length ? diagnosen : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Speichern fehlgeschlagen");
      }

      const result = await response.json();
      onSave(result.data?.notes, result.data?.diagnosen);
      setIsEditing(false);
    } catch (error) {
      console.error("Failed to save nursing info:", error);
      setSaveError(
        error instanceof Error ? error.message : "Speichern fehlgeschlagen. Bitte erneut versuchen."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AccordionSection
      id="klinische-informationen"
      title="Pflegerische Informationen & Diagnosen"
      isOpen={isOpen}
      onToggle={onToggle}
      actionButton={
        !isEditing && (
          <button
            type="button"
            onClick={handleEdit}
            className="flex items-center gap-1 text-xs font-medium text-brand-ink hover:text-brand-ink min-h-[44px]"
            aria-label="Pflegerische Informationen bearbeiten"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span className="sr-only">Bearbeiten</span>
          </button>
        )
      }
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
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              inputClass="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink"
              placeholder="Diagnose suchen (z.B. I10, E11.9)..."
            />
          </div>
          {saveError && (
            <p className="text-xs text-danger-800 bg-danger-100 px-3 py-2 rounded">{saveError}</p>
          )}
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
              disabled={isSaving}
              className="px-3 py-1.5 text-sm font-semibold bg-brand-ink text-white rounded-lg hover:bg-brand-ink disabled:opacity-50"
            >
              {isSaving ? "Speichern..." : "Speichern"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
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
                    title={`${diag.code}: ${diag.name}`}
                    className="inline-flex items-center px-2 py-0.5 rounded-[4mm] text-[8pt] font-semibold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 max-w-[200px] truncate"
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
  patientId,
  localKlient,
  isOpen,
  onToggle,
  onSave,
}: {
  patientId: string;
  localKlient: Klient;
  isOpen?: boolean;
  onToggle?: () => void;
  onSave: (patch: Partial<Klient>) => void;
}) {
  const router = useRouter();
  const [localEditing, setLocalEditing] = useState(false);
  const [localData, setLocalData] = useState({
    krankenkasse: localKlient.krankenkasse ?? "",
    versicherungsnr: localKlient.versicherungsnr ?? "",
    pflegeGrad: localKlient.pflegeGrad ?? "",
    kostentraegerSelbstanteil:
      (localKlient.kostentraegerSelbstanteil as unknown) === true
        ? "selbst"
        : (localKlient.kostentraegerSelbstanteil as unknown) === false
          ? "kontakt"
          : (localKlient.kostentraegerSelbstanteil ?? ("selbst" as const)),
    kostentraegerId: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const pflegeGradNormalized = localData.pflegeGrad
        ? localData.pflegeGrad.replace("PG", "pg")
        : undefined;
      const body: Record<string, unknown> = {
        versichertenNummer: localData.versicherungsnr || undefined,
        pflegeGrad: pflegeGradNormalized || undefined,
        kostentraegerSelbstanteil:
          localData.kostentraegerSelbstanteil === "selbst"
            ? true
            : localData.kostentraegerSelbstanteil === "kontakt"
              ? false
              : undefined,
      };
      if (localData.kostentraegerId) {
        body.kostentraegerId = localData.kostentraegerId;
      }
      const response = await fetch(`/api/v1/patients/${patientId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Speichern fehlgeschlagen");
      }

      const result = await response.json();
      onSave({
        krankenkasse: localData.krankenkasse,
        versicherungsnr: localData.versicherungsnr,
        pflegeGrad: localData.pflegeGrad,
        kostentraegerSelbstanteil: localData.kostentraegerSelbstanteil,
      });
      setLocalEditing(false);
      router.refresh();
    } catch (error) {
      console.error("Failed to save billing info:", error);
      setSaveError(
        error instanceof Error ? error.message : "Speichern fehlgeschlagen. Bitte erneut versuchen."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = () => {
    setLocalData({
      krankenkasse: localKlient.krankenkasse ?? "",
      versicherungsnr: localKlient.versicherungsnr ?? "",
      pflegeGrad: localKlient.pflegeGrad ?? "",
      kostentraegerSelbstanteil: localKlient.kostentraegerSelbstanteil ?? "selbst",
      kostentraegerId: "",
    });
    setLocalEditing(true);
  };

  return (
    <AccordionSection
      id="abrechnung-kv"
      title="Abrechnung und Kostenträger"
      isOpen={isOpen}
      onToggle={onToggle}
      actionButton={
        !localEditing && (
          <button
            type="button"
            onClick={handleEdit}
            className="flex items-center gap-1 text-xs font-medium text-brand-ink hover:text-brand-ink min-h-[44px]"
            aria-label="Abrechnung und Kostenträger bearbeiten"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span className="sr-only">Bearbeiten</span>
          </button>
        )
      }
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
                inputClass="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              className="flex-1 max-w-xs px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-right focus:outline-none focus:ring-2 focus:ring-brand-ink"
            >
              <option value="selbst">Klient selbst</option>
              <option value="kontakt">Angehöriger / Kontakt</option>
            </select>
          </div>
          {saveError && (
            <p className="text-xs text-danger-800 bg-danger-100 px-3 py-2 rounded">
              Fehler: {saveError}
            </p>
          )}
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
              disabled={isSaving}
              className="px-3 py-1.5 text-sm font-semibold bg-brand-ink text-white rounded-lg hover:bg-brand-ink disabled:opacity-50"
            >
              {isSaving ? "Speichern..." : "Speichern"}
            </button>
          </div>
        </div>
      ) : (
        <dl className="divide-y divide-gray-100">
          {localKlient.krankenkasse && <Row label="Kasse" value={localKlient.krankenkasse} />}
          {localKlient.versicherungsnr && (
            <Row label="Vers.-Nr." value={localKlient.versicherungsnr} />
          )}
          {localKlient.pflegeGrad && (
            <Row label="Pflegegrad">
              <span className="text-xs font-semibold text-brand-ink bg-brand-mist px-2 py-0.5 rounded-full">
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
    KRANKENHAUS:
      "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    REHABILITATION:
      "bg-info-100 text-info-800 dark:bg-info-900 dark:text-info-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    KURZZEITPFLEGE:
      "bg-info-100 text-info-800 dark:bg-info-900 dark:text-info-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    URLAUB_KLIENT:
      "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    SONSTIGES:
      "bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: fetchCareHistory is defined below but captured by closure; patientId is the real trigger
  useEffect(() => {
    fetchCareHistory();
  }, [patientId]);

  const fetchCareHistory = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiClient.get<{ data: CareHistory }>(
        `/api/v1/patients/${patientId}/care-history`
      );
      setHistory(result.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      await apiClient.post(`/api/v1/patients/${patientId}/care-interruptions`, {
        type: newType,
        startDate,
        endDate: endDate || null,
        notes: notes || null,
      });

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
      await apiClient.delete(`/api/v1/patients/${patientId}/care-interruptions/${interruptionId}`);
      await fetchCareHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete interruption");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-ink" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-danger-800 text-sm bg-danger-100 p-3 rounded-lg">
        Fehler: {error}
        <button
          type="button"
          onClick={fetchCareHistory}
          className="ml-2 underline text-danger-700 hover:text-danger-900"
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
      <span className="px-2 py-0.5 text-[8pt] font-semibold rounded-[4mm] bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200">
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
          className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-ink text-white text-xs font-semibold rounded-lg hover:bg-brand-ink"
        >
          <span className="text-lg leading-none">+</span> Unterbrechung
        </button>
      </div>

      {history?.billingBlocked && history.activeInterruption && (
        <div className="bg-warning-100 border border-warning-200 dark:bg-warning-900 dark:border-warning-800 rounded-lg p-3 flex items-start gap-2">
          <svg
            className="w-5 h-5 text-warning-800 dark:text-warning-200 shrink-0 mt-0.5"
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
                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              <OraiDatePicker
                value={startDate ? new Date(startDate) : null}
                onChange={(date) => setStartDate(date ? date.toISOString().split("T")[0]! : "")}
              />
            </div>
            <div>
              <label htmlFor="interruption-end" className="block text-xs text-gray-500 mb-1">
                Bis (optional)
              </label>
              <OraiDatePicker
                value={endDate ? new Date(endDate) : null}
                onChange={(date) => setEndDate(date ? date.toISOString().split("T")[0]! : "")}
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
                className="w-full px-3 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
              className="px-3 py-1.5 text-sm font-semibold bg-brand-ink text-white rounded-lg hover:bg-brand-ink disabled:opacity-50 disabled:cursor-not-allowed"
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
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    setShowLoading(true);
    const timer = setTimeout(() => setShowLoading(false), 150);
    return () => clearTimeout(timer);
  }, []);

  if (showLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Spinner size="lg" />
        <span className="ml-3 text-sm text-gray-500">Lade Leistungsplanung...</span>
      </div>
    );
  }

  return <LeistungsplanungWorkbench patientId={patientId} />;
}

function PflegedokuTabWrapper({ patientId }: { patientId: string }) {
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    setShowLoading(true);
    const timer = setTimeout(() => setShowLoading(false), 150);
    return () => clearTimeout(timer);
  }, []);

  if (showLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Spinner size="lg" />
        <span className="ml-3 text-sm text-gray-500">Lade Pflegedoku...</span>
      </div>
    );
  }

  return <PflegedokuTab patientId={patientId} />;
}

function BiografieTabWrapper({ patientId }: { patientId: string }) {
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    setShowLoading(true);
    const timer = setTimeout(() => setShowLoading(false), 150);
    return () => clearTimeout(timer);
  }, []);

  if (showLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Spinner size="lg" />
        <span className="ml-3 text-sm text-gray-500">Lade Biografie...</span>
      </div>
    );
  }

  return <BiografieTab patientId={patientId} />;
}

function DokumenteTabWrapper({ patientId }: { patientId: string }) {
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    setShowLoading(true);
    const timer = setTimeout(() => setShowLoading(false), 150);
    return () => clearTimeout(timer);
  }, []);

  if (showLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Spinner size="lg" />
        <span className="ml-3 text-sm text-gray-500">Lade Dokumente...</span>
      </div>
    );
  }

  return <DokumenteTab patientId={patientId} />;
}

function SpezialisierungenTabWrapper({ patientId }: { patientId: string }) {
  const [showLoading, setShowLoading] = useState(true);

  useEffect(() => {
    setShowLoading(true);
    const timer = setTimeout(() => setShowLoading(false), 150);
    return () => clearTimeout(timer);
  }, []);

  if (showLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Spinner size="lg" />
        <span className="ml-3 text-sm text-gray-500">Lade Spezialisierungen...</span>
      </div>
    );
  }

  return <SpezialisierungenTab patientId={patientId} />;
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
    uploadedBy: "Pflegedienst Orai",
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
      const response = await fetch(`/api/v1/patients/${patientId}/documents/${doc.id}/download`, {
        headers: getAuthHeaders(),
      });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.name;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error(`Download fehlgeschlagen: ${doc.name}`);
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
          headers: getAuthHeaders(),
          body: formData,
        });
        if (!response.ok) throw new Error("Upload failed");
        toast.success("Upload erfolgreich");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Upload fehlgeschlagen");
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
          className="flex items-center gap-1.5 bg-brand-ink text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-brand-ink transition-colors"
          aria-label="Dokument hochladen"
        >
          <Plus className="w-3.5 h-3.5" />
          Hochladen
        </button>
      </div>

      {/* Search & Filter */}
      <div className="px-4 py-3 border-b border-gray-100 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-ink" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Dokumente suchen..."
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-brand-ink"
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
                  ? "bg-brand-ink text-white"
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
              <FileText className="w-6 h-6 text-gray-400" />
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
                  <FileText className="w-5 h-5 text-brand-ink" />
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
                  <Download className="w-4 h-4 text-gray-600 group-hover:text-brand-ink" />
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

// ─── Spezialisierungen Tab ────────────────────────────────────────────────────

interface TenantLeistungsgrundlagen {
  sgb_xi_45b?: boolean;
  sapv?: boolean;
  aki?: boolean;
}

interface Entlastungsbetrag {
  month: string;
  used_cents: number;
  entitlement_cents: number;
}

interface SapvPatientVertrag {
  id: string;
  kvRegion: string;
  vertragsnummer: string;
  gueltigVon: string;
  gueltigBis: string | null;
}

interface AkiPatientVertrag {
  id: string;
  kasseIkNummer: string;
  kasseName: string;
  vertragsnummer: string;
  gueltigVon: string;
  gueltigBis: string | null;
}

function SpezialisierungenTab({ patientId }: { patientId: string }) {
  const [tenantLg, setTenantLg] = useState<TenantLeistungsgrundlagen | null>(null);
  const [entlastungsbetraege, setEntlastungsbetraege] = useState<Entlastungsbetrag[]>([]);
  const [sapvVertraege, setSapvVertraege] = useState<SapvPatientVertrag[]>([]);
  const [akiVertraege, setAkiVertraege] = useState<AkiPatientVertrag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [lgRes, ebRes, sapvRes, akiRes] = await Promise.allSettled([
          fetch("/api/v1/settings/tenant/leistungsgrundlagen", {
            headers: getAuthHeaders(),
          }).then((r) => r.json()),
          fetch(`/api/v1/patients/${patientId}/entlastungsbetraege`, {
            headers: getAuthHeaders(),
          }).then((r) => r.json()),
          fetch(`/api/v1/patients/${patientId}/sapv-vertraege`, {
            headers: getAuthHeaders(),
          }).then((r) => r.json()),
          fetch(`/api/v1/patients/${patientId}/aki-vertraege`, {
            headers: getAuthHeaders(),
          }).then((r) => r.json()),
        ]);
        if (lgRes.status === "fulfilled") {
          const raw = lgRes.value;
          if (Array.isArray(raw)) {
            setTenantLg({
              sgb_xi_45b: raw.includes("sgb_xi_45b"),
              sapv: raw.includes("sapv"),
              aki: raw.includes("aki"),
            });
          } else {
            setTenantLg(raw as TenantLeistungsgrundlagen);
          }
        }
        if (ebRes.status === "fulfilled") {
          const data = ebRes.value;
          setEntlastungsbetraege(Array.isArray(data) ? data : (data?.data ?? []));
        }
        if (sapvRes.status === "fulfilled") {
          const data = sapvRes.value;
          setSapvVertraege(Array.isArray(data) ? data : (data?.data ?? []));
        }
        if (akiRes.status === "fulfilled") {
          const data = akiRes.value;
          setAkiVertraege(Array.isArray(data) ? data : (data?.data ?? []));
        }
      } catch {
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [patientId]);

  if (loading) {
    return <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>;
  }

  const hasAny = tenantLg?.sgb_xi_45b || tenantLg?.sapv || tenantLg?.aki;

  if (!hasAny) {
    return (
      <div className="py-12 text-center text-gray-400 text-sm">
        Keine Spezialisierungen aktiviert. Einstellungen unter Mein Pflegedienst →
        Leistungsgrundlagen.
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-xl">
      {tenantLg?.sgb_xi_45b && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700">§45b SGB XI – Entlastungsbetrag</h3>
          </div>
          <div className="px-4 py-3 bg-white">
            {entlastungsbetraege.length === 0 ? (
              <p className="text-sm text-gray-400">Kein §45b-Bedarf dokumentiert.</p>
            ) : (
              <div className="space-y-3">
                {entlastungsbetraege.map((eb) => {
                  const pct = Math.min(
                    100,
                    Math.round((eb.used_cents / eb.entitlement_cents) * 100)
                  );
                  return (
                    <div key={eb.month}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-gray-500">{eb.month}</span>
                        <span className="text-xs font-medium text-gray-700">
                          {(eb.used_cents / 100).toFixed(2).replace(".", ",")} € /{" "}
                          {(eb.entitlement_cents / 100).toFixed(2).replace(".", ",")} €
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 100 ? "bg-[var(--color-danger)]" : "bg-brand-mist"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {tenantLg?.sapv && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700">SAPV §37b SGB V</h3>
          </div>
          <div className="px-4 py-3 bg-white">
            {sapvVertraege.length === 0 ? (
              <p className="text-sm text-gray-400">Kein SAPV-Vertrag für diesen Patienten.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {sapvVertraege.map((v) => (
                  <div key={v.id} className="py-2 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{v.kvRegion}</p>
                      <p className="text-xs text-gray-500 font-mono">{v.vertragsnummer}</p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      {v.gueltigVon} – {v.gueltigBis ?? "offen"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tenantLg?.aki && (
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700">AKI §37c SGB V</h3>
          </div>
          <div className="px-4 py-3 bg-white">
            {akiVertraege.length === 0 ? (
              <p className="text-sm text-gray-400">AKI-Versorgung noch nicht konfiguriert.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {akiVertraege.map((v) => (
                  <div key={v.id} className="py-2 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{v.kasseName}</p>
                      <p className="text-xs text-gray-500 font-mono">
                        {v.kasseIkNummer} · {v.vertragsnummer}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 whitespace-nowrap">
                      {v.gueltigVon} – {v.gueltigBis ?? "offen"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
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
    genehmigt:
      "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    eingereicht:
      "bg-[var(--brand-slate)] text-white rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    abgelehnt:
      "bg-danger-100 text-danger-800 dark:bg-danger-900 dark:text-danger-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    abgelaufen:
      "bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    entwurf:
      "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    aktiv:
      "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    pausiert:
      "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    beendet:
      "bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    abgerechnet:
      "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-200 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
    signiert:
      "bg-[var(--brand-slate)] text-white rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5",
  };
  return (
    <span
      className={`${styles[status] || "bg-gray-100 text-gray-600 rounded-[4mm] font-semibold text-[8pt] px-2 py-0.5"}`}
    >
      {status}
    </span>
  );
}
