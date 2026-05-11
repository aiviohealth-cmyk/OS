"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  usePflegebudgetSummary,
  useLeistungsplanungen,
  useLnwStatus,
} from "@/hooks/useLeistungsplanung";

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
  const [isEditing, setIsEditing] = useState(false);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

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

        {/* Filter button with dropdown */}
        <div className="px-3 pb-2 shrink-0 relative">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeFilter !== "all"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              aria-label="Filter öffnen"
              aria-expanded={showFilterDropdown}
            >
              <FilterIcon className="w-3.5 h-3.5" />
              Filter
              {activeFilter !== "all" && (
                <span className="ml-1 w-4 h-4 flex items-center justify-center bg-white/20 rounded-full text-xs">
                  {FILTER_CHIPS.find((c) => c.id === activeFilter)?.label?.[0]}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowDrawer(true)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                pgFilter
                  ? "bg-blue-100 text-blue-700"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
              aria-label="Pflegegrad filtern"
            >
              <FilterIcon className="w-3.5 h-3.5" />
              PG {pgFilter || ""}
            </button>
            <span className="text-xs text-gray-500">
              {filtered.length} {filtered.length === 1 ? "Klient" : "Klienten"}
            </span>
          </div>

          {/* Filter dropdown */}
          {showFilterDropdown && (
            <div className="absolute top-full left-3 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[160px]">
              {FILTER_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    setFilter(chip.id);
                    setShowFilterDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors ${
                    activeFilter === chip.id
                      ? "bg-blue-600 text-white"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                  aria-pressed={activeFilter === chip.id}
                >
                  {chip.label}
                </button>
              ))}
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
        {activeTab === "stammdaten" && <StammdatenTab klient={klient} onEdit={onEdit} />}
        {activeTab === "leistungsplanung" && <LeistungsplanungTab patientId={klient.id} />}
        {activeTab === "dokumente" && <DokumenteTab patientId={klient.id} />}
        {activeTab === "pflegedoku" && <PflegedokuTab patientId={klient.id} />}
      </div>
    </div>
  );
}

function StammdatenTab({
  klient,
  onEdit,
}: {
  klient: Klient;
  onEdit?: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    vorname: klient.vorname,
    nachname: klient.nachname,
    geburtsdatum: klient.geburtsdatum || "",
    adresse: klient.adresse || "",
    telefon: klient.telefon || "",
    krankenkasse: klient.krankenkasse || "",
    versicherungsnr: klient.versicherungsnr || "",
    pflegeGrad: klient.pflegeGrad || "",
  });

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleSave = () => {
    // TODO: Call PATCH /api/v1/patients/:id
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setFormData({
      vorname: klient.vorname,
      nachname: klient.nachname,
      geburtsdatum: klient.geburtsdatum || "",
      adresse: klient.adresse || "",
      telefon: klient.telefon || "",
      krankenkasse: klient.krankenkasse || "",
      versicherungsnr: klient.versicherungsnr || "",
      pflegeGrad: klient.pflegeGrad || "",
    });
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  if (isEditing) {
    return (
      <div className="flex flex-col gap-4 max-w-xl">
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Persönliche Daten
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="text-xs font-medium text-gray-600 hover:text-gray-700 px-2 py-1"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded-lg"
              >
                Speichern
              </button>
            </div>
          </div>
          <div className="p-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="vorname" className="block text-xs font-medium text-gray-500 mb-1">
                  Vorname
                </label>
                <input
                  id="vorname"
                  type="text"
                  value={formData.vorname}
                  onChange={(e) => handleChange("vorname", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
              <div>
                <label htmlFor="nachname" className="block text-xs font-medium text-gray-500 mb-1">
                  Nachname
                </label>
                <input
                  id="nachname"
                  type="text"
                  value={formData.nachname}
                  onChange={(e) => handleChange("nachname", e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="geburtsdatum"
                className="block text-xs font-medium text-gray-500 mb-1"
              >
                Geburtsdatum
              </label>
              <input
                id="geburtsdatum"
                type="date"
                value={formData.geburtsdatum}
                onChange={(e) => handleChange("geburtsdatum", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label htmlFor="adresse" className="block text-xs font-medium text-gray-500 mb-1">
                Adresse
              </label>
              <input
                id="adresse"
                type="text"
                value={formData.adresse}
                onChange={(e) => handleChange("adresse", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label htmlFor="telefon" className="block text-xs font-medium text-gray-500 mb-1">
                Telefon
              </label>
              <input
                id="telefon"
                type="tel"
                value={formData.telefon}
                onChange={(e) => handleChange("telefon", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Krankenkasse
            </h3>
          </div>
          <div className="p-4 space-y-4">
            <div>
              <label
                htmlFor="krankenkasse"
                className="block text-xs font-medium text-gray-500 mb-1"
              >
                Kasse
              </label>
              <input
                id="krankenkasse"
                type="text"
                value={formData.krankenkasse}
                onChange={(e) => handleChange("krankenkasse", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label
                htmlFor="versicherungsnr"
                className="block text-xs font-medium text-gray-500 mb-1"
              >
                Vers.-Nr.
              </label>
              <input
                id="versicherungsnr"
                type="text"
                value={formData.versicherungsnr}
                onChange={(e) => handleChange("versicherungsnr", e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      {/* Personal data card */}
      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Persönliche Daten
          </h3>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 active:scale-95 transition-transform"
              aria-label="Stammdaten bearbeiten"
            >
              <EditIcon className="w-3.5 h-3.5" />
              Bearbeiten
            </button>
          )}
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

      {/* Krankenkassenkarte */}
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

function LeistungsplanungTab({ patientId }: { patientId: string }) {
  const now = new Date();
  const { data: budget, isLoading: budgetLoading } = usePflegebudgetSummary(
    patientId,
    now.getFullYear(),
    now.getMonth() + 1
  );
  const { data: leistungsplanungen, isLoading: lpLoading } = useLeistungsplanungen(patientId);
  const { data: lnwStatus, isLoading: lnwLoading } = useLnwStatus(patientId);

  const isLoading = budgetLoading || lpLoading || lnwLoading;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="w-12 h-12 rounded-full bg-gray-100 animate-pulse" />
        <p className="text-sm font-medium text-gray-500">Lade Leistungsplanung...</p>
      </div>
    );
  }

  const activeKv = leistungsplanungen?.[0];

  return (
    <div className="space-y-6">
      {/* Active KV Info */}
      {activeKv && (
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Aktiver Kostenvoranschlag
            </h3>
            <LeistungsplanungStatusBadge status={activeKv.status} />
          </div>
          <dl className="divide-y divide-gray-100">
            {activeKv.validFrom && (
              <Row label="Gültig von">
                <span className="text-sm font-medium text-gray-900">
                  {new Date(activeKv.validFrom).toLocaleDateString("de-DE")}
                </span>
              </Row>
            )}
            {activeKv.validTo && (
              <Row label="Gültig bis">
                <span className="text-sm font-medium text-gray-900">
                  {new Date(activeKv.validTo).toLocaleDateString("de-DE")}
                </span>
              </Row>
            )}
            <Row label="Leistungsart">
              <span className="text-sm font-medium text-gray-900">
                {leistungsartLabel(activeKv.leistungsart)}
              </span>
            </Row>
          </dl>
        </section>
      )}

      {/* Budget Summary */}
      {budget ? (
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-gray-100">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Budget Übersicht ({budget.pflegeGrad})
            </h3>
          </div>
          <dl className="divide-y divide-gray-100">
            <Row label="Gesamtbudget">
              <span className="text-sm font-semibold text-gray-900">
                {formatCents(budget.totalBudgetCents)}
              </span>
            </Row>
            <Row label="Geplant">
              <span className="text-sm font-medium text-gray-900">
                {formatCents(budget.totalPlannedCents)}
              </span>
            </Row>
            <Row label="Verfügbar">
              <span className="text-sm font-medium text-gray-900">
                {formatCents(Math.max(0, budget.totalBudgetCents - budget.totalPlannedCents))}
              </span>
            </Row>
            {budget.overBudget && (
              <Row label="Status">
                <LeistungsplanungStatusBadge status="über Budget" />
              </Row>
            )}
          </dl>
        </section>
      ) : (
        <EmptyState
          icon={CalendarIcon}
          title="Keine Budgetdaten"
          description="Für diesen Klienten liegen noch keine Budgetdaten vor."
        />
      )}

      {/* Leistungsnachweise */}
      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Leistungsnachweise
          </h3>
        </div>
        {lnwStatus && lnwStatus.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Monat
                  </th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                    Betrag
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {lnwStatus.map((lnw) => (
                  <tr key={lnw.id}>
                    <td className="px-4 py-2 text-gray-900">{formatMonth(lnw.month)}</td>
                    <td className="px-4 py-2">
                      <LeistungsplanungStatusBadge
                        status={
                          lnw.status === "billed"
                            ? "abgerechnet"
                            : lnw.status === "submitted"
                              ? "eingereicht"
                              : lnw.status === "signed"
                                ? "signiert"
                                : "entwurf"
                        }
                      />
                    </td>
                    <td className="px-4 py-2 text-right text-gray-900">
                      {formatCents(lnw.amountCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-gray-500">Keine Leistungsnachweise vorhanden</p>
          </div>
        )}
      </section>
    </div>
  );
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
