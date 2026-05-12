"use client";

import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api/client";
import { getSubTenants } from "@/lib/api/sub-tenants";
import { Card, CardHeader, CardContent } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/molecules/Modal";

// ─── Types ───────────────────────────────────────────────────────────────────

interface TenantConfig {
  logoUrl?: string | null;
  strasseHausnummer?: string | null;
  plzOrt?: string | null;
  telefon?: string | null;
  email?: string | null;
  datenschutzbeauftragterName?: string | null;
  datenschutzbeauftragterEmail?: string | null;
}

interface TenantData {
  id: string;
  name: string;
  bundesland: string;
  ikNummer?: string | null;
  config: TenantConfig | null;
}

interface Leistungskomplex {
  id: string;
  lkNumber: string;
  name: string;
  description?: string | null;
  sgbType: "XI" | "V";
  isAktiviert: boolean;
}

interface Vehicle {
  id: string;
  name: string;
  licensePlate?: string | null;
  type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "fahrrad" | "e-bike" | "other";
  status: "active" | "inactive" | "in_maintenance";
  capacityPersons: number;
  notes?: string | null;
  currentDriverId?: string | null;
}

interface LogbookEntry {
  id: string;
  date: string;
  kmStart: number;
  kmEnd: number;
  purpose: string;
  driverName: string;
  from: string;
  to: string;
}

interface DriverAssignment {
  id: string;
  driverId: string;
  driverName: string;
  startDate: string;
  endDate?: string | null;
  notes?: string | null;
}

interface SubTenant {
  id: string;
  name: string;
  type: "ambulant" | "wg" | "tagespflege" | "intensiv" | "sonstiges";
  description: string | null;
  status: "draft" | "active" | "inactive";
  stats: {
    employees: number;
    patients: number;
    tours: number;
    kvClaims: number;
  };
}

type Tab = "organisation" | "leistungen" | "standorte" | "fuhrpark";

// ─── Toast ───────────────────────────────────────────────────────────────────

function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-medium shadow-lg md:bottom-6">
      {message}
    </div>
  );
}

// ─── Tab Bar ─────────────────────────────────────────────────────────────────

const TABS: { key: Tab; label: string }[] = [
  { key: "organisation", label: "Organisationsdaten" },
  { key: "leistungen", label: "Leistungskataloge" },
  { key: "standorte", label: "Standorte" },
  { key: "fuhrpark", label: "Fuhrparkverwaltung" },
];

function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <div className="flex border-b border-slate-200 dark:border-slate-700">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px ${
            active === tab.key
              ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
              : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

// ─── Tab 1: Organisationsdaten ────────────────────────────────────────────────

function OrgTab({
  tenant,
  onSaved,
}: {
  tenant: TenantData | null;
  onSaved: (msg: string) => void;
}) {
  const cfg = tenant?.config;
  const [form, setForm] = useState({
    name: tenant?.name ?? "",
    ikNummer: tenant?.ikNummer ?? "",
    logoUrl: cfg?.logoUrl ?? "",
    strasseHausnummer: cfg?.strasseHausnummer ?? "",
    plzOrt: cfg?.plzOrt ?? "",
    telefon: cfg?.telefon ?? "",
    email: cfg?.email ?? "",
    datenschutzbeauftragterName: cfg?.datenschutzbeauftragterName ?? "",
    datenschutzbeauftragterEmail: cfg?.datenschutzbeauftragterEmail ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ikError, setIkError] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (tenant) {
      setForm({
        name: tenant.name ?? "",
        ikNummer: tenant.ikNummer ?? "",
        logoUrl: cfg?.logoUrl ?? "",
        strasseHausnummer: cfg?.strasseHausnummer ?? "",
        plzOrt: cfg?.plzOrt ?? "",
        telefon: cfg?.telefon ?? "",
        email: cfg?.email ?? "",
        datenschutzbeauftragterName: cfg?.datenschutzbeauftragterName ?? "",
        datenschutzbeauftragterEmail: cfg?.datenschutzbeauftragterEmail ?? "",
      });
    }
  }, [tenant, cfg]);

  async function handleLogoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(file.type)) {
      setLogoUploadError("Nur PNG, JPG oder SVG erlaubt.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoUploadError("Datei darf max. 5 MB groß sein.");
      return;
    }
    setLogoUploading(true);
    setLogoUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const res = await fetch(`${baseUrl}/api/v1/settings/tenant/logo`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });
      if (!res.ok) throw new Error("Upload fehlgeschlagen");
      const { logoUrl } = await res.json();
      setForm((f) => ({ ...f, logoUrl }));
    } catch {
      setLogoUploadError("Logo-Upload fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setLogoUploading(false);
    }
  }

  function set(field: string, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function validateIkNummer(value: string): string | null {
    if (!value) return null;
    if (!/^\d{9}$/.test(value)) {
      return "IK-Nummer muss genau 9 Ziffern enthalten";
    }
    return null;
  }

  function setWithIkValidation(value: string) {
    setForm((f) => ({ ...f, ikNummer: value }));
    const error = validateIkNummer(value);
    setIkError(error);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (ikError) return;
    setSaving(true);
    setError(null);
    try {
      await apiClient.put("/api/v1/settings/tenant/config", {
        ...form,
        name: form.name || null,
        ikNummer: form.ikNummer || null,
        logoUrl: form.logoUrl || null,
        strasseHausnummer: form.strasseHausnummer || null,
        plzOrt: form.plzOrt || null,
        telefon: form.telefon || null,
        email: form.email || null,
        datenschutzbeauftragterName: form.datenschutzbeauftragterName || null,
        datenschutzbeauftragterEmail: form.datenschutzbeauftragterEmail || null,
      });
      onSaved("Organisationsdaten gespeichert");
    } catch {
      setError("Fehler beim Speichern. Bitte erneut versuchen.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Pflegedienst
          </h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 mb-4">
            <Input
              label="Name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Pflegedienst Name"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-slate-500">Bundesland</p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
                {tenant?.bundesland ?? "–"}
              </p>
              <p className="text-xs text-slate-400 mt-1">Änderung über Support</p>
            </div>
            <div className="space-y-1">
              <Input
                label="IK-Nummer"
                value={form.ikNummer}
                onChange={(e) => setWithIkValidation(e.target.value)}
                placeholder="123456789"
                maxLength={9}
              />
              {ikError && <p className="text-xs text-red-600 mt-1">{ikError}</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Kontaktdaten
          </h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Input
              label="Straße & Hausnummer"
              value={form.strasseHausnummer}
              onChange={(e) => set("strasseHausnummer", e.target.value)}
              placeholder="Musterstraße 1"
            />
            <Input
              label="PLZ & Ort"
              value={form.plzOrt}
              onChange={(e) => set("plzOrt", e.target.value)}
              placeholder="12345 Musterstadt"
            />
            <Input
              label="Telefon"
              type="tel"
              value={form.telefon}
              onChange={(e) => set("telefon", e.target.value)}
              placeholder="+49 221 123456"
            />
            <Input
              label="E-Mail"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="kontakt@pflegedienst.de"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">Logo</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {form.logoUrl && (
              <img
                src={form.logoUrl}
                alt="Logo-Vorschau"
                className="h-16 w-auto object-contain rounded border border-slate-200 dark:border-slate-700 p-1"
              />
            )}
            <label className="block">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Logo hochladen (PNG, JPG, SVG — max. 5 MB)
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                onChange={handleLogoFileChange}
                disabled={logoUploading}
                className="mt-1 block w-full text-sm text-slate-500 file:mr-3 file:rounded file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200 dark:file:bg-slate-700 dark:file:text-slate-300 disabled:opacity-50"
              />
            </label>
            {logoUploading && <p className="text-sm text-slate-500">Wird hochgeladen…</p>}
            {logoUploadError && <p className="text-sm text-red-600">{logoUploadError}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">Datenschutz</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Input
              label="Datenschutzbeauftragte(r) – Name"
              value={form.datenschutzbeauftragterName}
              onChange={(e) => set("datenschutzbeauftragterName", e.target.value)}
              placeholder="Max Mustermann"
            />
            <Input
              label="Datenschutzbeauftragte(r) – E-Mail"
              type="email"
              value={form.datenschutzbeauftragterEmail}
              onChange={(e) => set("datenschutzbeauftragterEmail", e.target.value)}
              placeholder="dsb@pflegedienst.de"
            />
          </div>
        </CardContent>
      </Card>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex justify-end">
        <Button type="submit" variant="primary" isLoading={saving}>
          Speichern
        </Button>
      </div>
    </form>
  );
}

// ─── Tab 2: Leistungskataloge ─────────────────────────────────────────────────

function LeistungenTab({ onSaved }: { onSaved: (msg: string) => void }) {
  const [items, setItems] = useState<Leistungskomplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "XI" | "V">("all");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    apiClient
      .get<Leistungskomplex[]>("/api/v1/settings/tenant/leistungskomplexe")
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function toggleLk(id: string) {
    setItems((prev) =>
      prev.map((lk) => (lk.id === id ? { ...lk, isAktiviert: !lk.isAktiviert } : lk))
    );
    setDirty(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const aktivierteLkIds = items.filter((lk) => lk.isAktiviert).map((lk) => lk.id);
      await apiClient.patch("/api/v1/settings/tenant/leistungskomplexe", { aktivierteLkIds });
      setDirty(false);
      onSaved("Leistungskataloge gespeichert");
    } catch {
      // keep dirty so user can retry
    } finally {
      setSaving(false);
    }
  }

  const filtered = items.filter((lk) => {
    const matchSearch =
      !search ||
      lk.lkNumber.toLowerCase().includes(search.toLowerCase()) ||
      lk.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || lk.sgbType === filter;
    return matchSearch && matchFilter;
  });

  const aktiviert = items.filter((lk) => lk.isAktiviert).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          {aktiviert} von {items.length} Leistungskomplexe aktiviert
        </p>
        <Button
          type="button"
          variant="primary"
          size="sm"
          isLoading={saving}
          onClick={handleSave}
          disabled={!dirty}
        >
          Änderungen speichern
        </Button>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder="Suche nach LK-Nummer oder Name…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-1 shrink-0">
          {(["all", "XI", "V"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? "bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {f === "all" ? "Alle" : `SGB ${f}`}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-sm">Lädt…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          Keine Leistungskomplexe gefunden
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          {filtered.map((lk) => (
            <div
              key={lk.id}
              className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <button
                type="button"
                role="switch"
                aria-checked={lk.isAktiviert}
                onClick={() => toggleLk(lk.id)}
                className={`relative shrink-0 w-10 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 ${
                  lk.isAktiviert ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"
                }`}
              >
                <span
                  className={`block w-4 h-4 bg-white rounded-full shadow transition-transform absolute top-1 ${
                    lk.isAktiviert ? "left-5" : "left-1"
                  }`}
                />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono text-slate-500">{lk.lkNumber}</span>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                      lk.sgbType === "XI"
                        ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                        : "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                    }`}
                  >
                    SGB {lk.sgbType}
                  </span>
                </div>
                <p className="text-sm text-slate-900 dark:text-slate-50 truncate">{lk.name}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab 2: Standorte ─────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: SubTenant["status"] }) {
  const colors = {
    draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
    active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    inactive: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  };
  const labels = {
    draft: "Entwurf",
    active: "Aktiv",
    inactive: "Inaktiv",
  };

  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colors[status]}`}>
      {labels[status]}
    </span>
  );
}

function StandorteTab({ onSaved }: { onSaved: (msg: string) => void }) {
  const [subTenants, setSubTenants] = useState<SubTenant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getSubTenants()
      .then(setSubTenants)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleEdit = (id: string) => {
    console.log("Edit sub-tenant:", id);
    onSaved("Standort bearbeiten (Mock)");
  };

  const handleDeactivate = (id: string) => {
    console.log("Deactivate sub-tenant:", id);
    onSaved("Standort deaktivieren (Mock)");
  };

  if (loading) {
    return <div className="py-12 text-center text-slate-400 text-sm">Lädt…</div>;
  }

  return (
    <div className="space-y-4">
      {subTenants.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <p>Keine Standorte vorhanden.</p>
          <p className="text-sm text-slate-400 mt-2">Standorte werden automatisch verwaltet.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
          {subTenants.map((tenant) => (
            <div
              key={tenant.id}
              className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700 last:border-b-0"
            >
              <div className="flex-1">
                <h3 className="font-medium text-slate-900 dark:text-slate-50">{tenant.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {tenant.type === "ambulant"
                    ? "Ambulanter Pflegedienst"
                    : tenant.type === "wg"
                      ? "Wohngemeinschaft"
                      : tenant.type === "tagespflege"
                        ? "Tagespflege"
                        : tenant.type === "intensiv"
                          ? "Intensivpflege"
                          : "Sonstiges"}
                </p>
                {tenant.description && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {tenant.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 mt-2">
                  <StatusBadge status={tenant.status} />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {tenant.stats.employees} Mitarbeiter, {tenant.stats.patients} Patienten
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => handleEdit(tenant.id)}>
                  Bearbeiten
                </Button>
                {tenant.status !== "inactive" && (
                  <Button variant="danger" size="sm" onClick={() => handleDeactivate(tenant.id)}>
                    Deaktivieren
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Tab 3: Fuhrparkverwaltung ────────────────────────────────────────────────

const VEHICLE_TYPE_LABELS: Record<Vehicle["type"], string> = {
  pkw: "PKW",
  e_pkw: "Elektroauto",
  transporter: "Transporter",
  kleinbus: "Kleinbus",
  roller: "Motorroller",
  fahrrad: "Fahrrad",
  "e-bike": "E-Bike",
  other: "Sonstiges",
};

const VEHICLE_STATUS_LABELS: Record<Vehicle["status"], string> = {
  active: "Aktiv",
  inactive: "Inaktiv",
  in_maintenance: "In Wartung",
};

function VehicleStatusBadge({ status }: { status: Vehicle["status"] }) {
  const colors = {
    active: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    inactive: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    in_maintenance: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colors[status]}`}>
      {VEHICLE_STATUS_LABELS[status]}
    </span>
  );
}

function LogbookTable({
  entries,
  onAdd,
}: {
  entries: LogbookEntry[];
  onAdd: () => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="py-8 text-center text-slate-400 text-sm">
        Keine Fahrtenbuch-Einträge vorhanden.
        <button
          type="button"
          onClick={onAdd}
          className="ml-2 text-blue-600 dark:text-blue-400 hover:underline"
        >
          Ersten Eintrag hinzufügen
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button type="button" variant="primary" size="sm" onClick={onAdd}>
          + Eintrag hinzufügen
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                Datum
              </th>
              <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
                Km
              </th>
              <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                Zweck
              </th>
              <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                Fahrer
              </th>
              <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400 hidden md:table-cell">
                Von → Nach
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                <td className="px-3 py-2 text-slate-900 dark:text-slate-50">{e.date}</td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                  {e.kmStart} → {e.kmEnd}
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 hidden sm:table-cell truncate max-w-xs">
                  {e.purpose}
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                  {e.driverName}
                </td>
                <td className="px-3 py-2 text-slate-600 dark:text-slate-400 hidden md:table-cell truncate max-w-xs">
                  {e.from} → {e.to}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DriverHistoryTable({
  assignments,
}: {
  assignments: DriverAssignment[];
}) {
  if (assignments.length === 0) {
    return <div className="py-6 text-center text-slate-400 text-sm">Keine Fahrer-Historie</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-xs">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              Fahrer
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              Von
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400 hidden sm:table-cell">
              Bis
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400 hidden sm:table-cell">
              Notizen
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
          {assignments.map((a) => (
            <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
              <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-50">
                {a.driverName}
              </td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{a.startDate}</td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                {a.endDate ?? "—"}
              </td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400 hidden sm:table-cell truncate max-w-xs">
                {a.notes ?? "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DriverAssignmentModal({
  vehicle,
  onClose,
  onAssigned,
}: {
  vehicle: Vehicle;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const [driverId, setDriverId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!driverId || !startDate) {
      setError("Fahrer und Startdatum sind Pflicht.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // Mock API call - will be implemented when BE is ready
      await new Promise((resolve) => setTimeout(resolve, 300));
      onAssigned();
    } catch {
      setError("Fehler beim Zuweisen.");
    } finally {
      setSaving(false);
    }
  }

  // Mock personnel list
  const personnel = [
    { id: "1", name: "Max Mustermann" },
    { id: "2", name: "Erika Musterfrau" },
    { id: "3", name: "Hans Müller" },
  ];

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Fahrer zuweisen: ${vehicle.name}`}
      footer={
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="driver-assignment-form" variant="primary" isLoading={saving}>
            Zuweisen
          </Button>
        </div>
      }
    >
      <form id="driver-assignment-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="driver-select"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Fahrer auswählen
          </label>
          <select
            id="driver-select"
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Bitte wählen...</option>
            {personnel.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <Input
          label="Startdatum"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <div>
          <label
            htmlFor="assignment-notes"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Notizen (optional)
          </label>
          <textarea
            id="assignment-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Optionale Notizen zur Zuweisung…"
          />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </form>
    </Modal>
  );
}

interface VehicleFormData {
  name: string;
  licensePlate: string;
  type: Vehicle["type"];
  capacityPersons: number;
  notes: string;
  status: Vehicle["status"];
}

function VehicleModal({
  vehicle,
  onClose,
  onSaved,
}: {
  vehicle: Vehicle | null;
  onClose: () => void;
  onSaved: (v: Vehicle) => void;
}) {
  const isEdit = !!vehicle;
  const [form, setForm] = useState<VehicleFormData>({
    name: vehicle?.name ?? "",
    licensePlate: vehicle?.licensePlate ?? "",
    type: vehicle?.type ?? "pkw",
    capacityPersons: vehicle?.capacityPersons ?? 1,
    notes: vehicle?.notes ?? "",
    status: vehicle?.status ?? "active",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof VehicleFormData, value: string | number) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || !form.type) {
      setError("Name und Typ sind Pflichtfelder.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        licensePlate: form.licensePlate || null,
        notes: form.notes || null,
      };
      let result: Vehicle;
      if (isEdit && vehicle) {
        result = await apiClient.patch<Vehicle>(`/api/v1/vehicles/${vehicle.id}`, payload);
      } else {
        result = await apiClient.post<Vehicle>("/api/v1/vehicles", payload);
      }
      onSaved(result);
    } catch {
      setError("Fehler beim Speichern.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={isEdit ? "Fahrzeug bearbeiten" : "Fahrzeug anlegen"}
      footer={
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="vehicle-form" variant="primary" isLoading={saving}>
            {isEdit ? "Speichern" : "Anlegen"}
          </Button>
        </div>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Name / Bezeichnung"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="VW Transporter T6"
        />
        <Input
          label="Kennzeichen"
          value={form.licensePlate}
          onChange={(e) => set("licensePlate", e.target.value)}
          placeholder="K-AB 1234"
        />
        <div>
          <label
            htmlFor="vehicle-type"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Fahrzeugtyp
          </label>
          <select
            id="vehicle-type"
            value={form.type}
            onChange={(e) => set("type", e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {(["pkw", "transporter", "fahrrad", "e-bike", "other"] as const).map((t) => (
              <option key={t} value={t}>
                {VEHICLE_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <Input
          label="Kapazität (Personen)"
          type="number"
          value={String(form.capacityPersons)}
          onChange={(e) => set("capacityPersons", Number(e.target.value))}
        />
        {isEdit && (
          <div>
            <label
              htmlFor="vehicle-status"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Status
            </label>
            <select
              id="vehicle-status"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="active">Aktiv</option>
              <option value="inactive">Inaktiv</option>
              <option value="in_maintenance">In Wartung</option>
            </select>
          </div>
        )}
        <div>
          <label
            htmlFor="vehicle-notes"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Notizen
          </label>
          <textarea
            id="vehicle-notes"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Optionale Notizen…"
          />
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </form>
    </Modal>
  );
}

function FuhrparkTab({ onSaved }: { onSaved: (msg: string) => void }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVehicle, setModalVehicle] = useState<Vehicle | null | "new">(null);
  const [expandedVehicleId, setExpandedVehicleId] = useState<string | null>(null);
  const [logbooks, setLogbooks] = useState<Record<string, LogbookEntry[]>>({});
  const [driverHistories, setDriverHistories] = useState<Record<string, DriverAssignment[]>>({});
  const [showDriverModal, setShowDriverModal] = useState<Vehicle | null>(null);

  const load = useCallback(() => {
    apiClient
      .get<Vehicle[]>("/api/v1/vehicles")
      .then(setVehicles)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (expandedVehicleId) {
      // Mock logbook fetch - replace with actual API call when ready
      const mockLogbook: LogbookEntry[] = [
        {
          id: "1",
          date: "2026-05-10",
          kmStart: 12000,
          kmEnd: 12045,
          purpose: "Patientenfahrt Müller",
          driverName: "Max Mustermann",
          from: "Büro",
          to: "Patient Musterstraße",
        },
        {
          id: "2",
          date: "2026-05-09",
          kmStart: 11960,
          kmEnd: 12000,
          purpose: "Schulung",
          driverName: "Erika Musterfrau",
          from: "Büro",
          to: "Schulungszentrum",
        },
      ];
      setLogbooks((prev) => ({ ...prev, [expandedVehicleId]: mockLogbook }));

      // Mock driver history fetch
      const mockHistory: DriverAssignment[] = [
        {
          id: "d1",
          driverId: "1",
          driverName: "Max Mustermann",
          startDate: "2026-01-01",
          endDate: null,
          notes: "Hauptfahrer",
        },
        {
          id: "d2",
          driverId: "2",
          driverName: "Erika Musterfrau",
          startDate: "2025-06-01",
          endDate: "2025-12-31",
          notes: "Vertretung",
        },
      ];
      setDriverHistories((prev) => ({ ...prev, [expandedVehicleId]: mockHistory }));
    }
  }, [expandedVehicleId]);

  function handleSaved(v: Vehicle) {
    setVehicles((prev) => {
      const idx = prev.findIndex((x) => x.id === v.id);
      return idx >= 0 ? prev.map((x, i) => (i === idx ? v : x)) : [v, ...prev];
    });
    setModalVehicle(null);
    onSaved(modalVehicle === "new" ? "Fahrzeug angelegt" : "Fahrzeug aktualisiert");
  }

  function toggleExpand(vehicleId: string) {
    setExpandedVehicleId((prev) => (prev === vehicleId ? null : vehicleId));
  }

  function handleDriverAssigned() {
    setShowDriverModal(null);
    onSaved("Fahrer zugewiesen");
  }

  const currentDriver = showDriverModal ? driverHistories[showDriverModal.id]?.[0] : null;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="primary" size="sm" onClick={() => setModalVehicle("new")}>
          + Fahrzeug anlegen
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-400 text-sm">Lädt…</div>
      ) : vehicles.length === 0 ? (
        <div className="py-12 text-center text-slate-400 text-sm">
          Noch keine Fahrzeuge hinterlegt.
        </div>
      ) : (
        <div className="space-y-2">
          {vehicles.map((v) => {
            const isExpanded = expandedVehicleId === v.id;
            const vehicleLogbook = logbooks[v.id] || [];
            const vehicleDrivers = driverHistories[v.id] || [];
            const currentDriverInfo = vehicleDrivers[0];

            return (
              <div
                key={v.id}
                className={`rounded-xl border transition-all ${
                  isExpanded
                    ? "border-blue-300 dark:border-blue-700"
                    : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400 w-8">
                          <button
                            type="button"
                            onClick={() => toggleExpand(v.id)}
                            className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                          >
                            {isExpanded ? "▼" : "▶"}
                          </button>
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400">
                          Fahrzeug
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400">
                          Kennzeichen
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                          Typ
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                          Kap.
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400">
                          Aktueller Fahrer
                        </th>
                        <th className="text-left px-4 py-3 font-medium text-slate-600 dark:text-slate-400">
                          Status
                        </th>
                        <th className="px-4 py-3" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
                      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        <td className="px-4 py-3 text-slate-400">
                          <button
                            type="button"
                            onClick={() => toggleExpand(v.id)}
                            className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                          >
                            {isExpanded ? "▼" : "▶"}
                          </button>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-50">
                          {v.name}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 font-mono text-xs">
                          {v.licensePlate ?? "–"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                          {VEHICLE_TYPE_LABELS[v.type]}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                          {v.capacityPersons}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {currentDriverInfo ? (
                            <span className="font-medium text-slate-900 dark:text-slate-50">
                              {currentDriverInfo.driverName}
                            </span>
                          ) : (
                            <span className="text-slate-400">–</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <VehicleStatusBadge status={v.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => setModalVehicle(v)}
                              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              Bearbeiten
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowDriverModal(v)}
                              className="text-xs text-green-600 dark:text-green-400 hover:underline"
                            >
                              Fahrer
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {isExpanded && (
                  <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4">
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                          Fahrtenbuch
                        </h4>
                        <LogbookTable
                          entries={vehicleLogbook}
                          onAdd={() => {
                            // TODO: Open logbook entry modal
                            onSaved("Fahrtenbuch-Eintrag hinzufügen (Mock)");
                          }}
                        />
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                          Fahrer-Historie
                        </h4>
                        <DriverHistoryTable assignments={vehicleDrivers} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalVehicle !== null && (
        <VehicleModal
          vehicle={modalVehicle === "new" ? null : modalVehicle}
          onClose={() => setModalVehicle(null)}
          onSaved={handleSaved}
        />
      )}

      {showDriverModal && (
        <DriverAssignmentModal
          vehicle={showDriverModal}
          onClose={() => setShowDriverModal(null)}
          onAssigned={handleDriverAssigned}
        />
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function MeinPflegedienstPage() {
  const [activeTab, setActiveTab] = useState<Tab>("organisation");
  const [tenant, setTenant] = useState<TenantData | null>(null);
  const [loadingTenant, setLoadingTenant] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<TenantData>("/api/v1/settings/tenant")
      .then(setTenant)
      .catch(() => {})
      .finally(() => setLoadingTenant(false));
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-0">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Mein Pflegedienst</h1>
        <p className="text-sm text-slate-500 mt-1">
          Stammdaten, Leistungskatalog und Fuhrpark verwalten
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
        <TabBar active={activeTab} onChange={setActiveTab} />

        <div className="p-4 md:p-6">
          {activeTab === "organisation" &&
            (loadingTenant ? (
              <div className="py-12 text-center text-slate-400 text-sm">Lädt…</div>
            ) : (
              <OrgTab tenant={tenant} onSaved={setToast} />
            ))}
          {activeTab === "leistungen" && <LeistungenTab onSaved={setToast} />}
          {activeTab === "standorte" && <StandorteTab onSaved={setToast} />}
          {activeTab === "fuhrpark" && <FuhrparkTab onSaved={setToast} />}
        </div>
      </div>

      {toast && <Toast message={toast} onDone={clearToast} />}
    </div>
  );
}
