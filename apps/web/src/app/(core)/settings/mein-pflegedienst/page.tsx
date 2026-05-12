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
  leistungsgrundlagen?: LeistungsgrundlagenConfig | null;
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

interface Privatleistung {
  id: string;
  name: string;
  description?: string | null;
  unitType: "einsatz" | "stunde" | "km";
  basePriceCents: number;
  timeMinutes?: number | null;
  isAktiviert: boolean;
}

type Leistungsgrundlage = "sgb_xi" | "sgb_v" | "privat";

interface LeistungsgrundlagenConfig {
  sgb_xi: boolean;
  sgb_v: boolean;
  privat: boolean;
}

interface Vehicle {
  id: string;
  name: string;
  licensePlate?: string | null;
  type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "fahrrad" | "e-bike" | "other";
  status: "active" | "inactive" | "in_maintenance";
  capacityPersons: number;
  notes?: string | null;
  currentDriver?: string | null;
}

interface LogbookEntry {
  id: string;
  date: string;
  startKm: number;
  endKm: number;
  purpose: string;
  driverName: string;
  from: string;
  to: string;
  notes?: string | null;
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

function formatPrice(cents: number, unitType: string): string {
  const euro = (cents / 100).toFixed(2).replace(".", ",");
  const unitLabels: Record<string, string> = {
    einsatz: "€/Eis.",
    stunde: "€/Std.",
    km: "€/km",
  };
  return `${euro} ${unitLabels[unitType] || "€"}`;
}

interface PrivatleistungFormData {
  name: string;
  description: string;
  basePriceCents: number;
  unitType: "einsatz" | "stunde" | "km";
  timeMinutes: number;
  isAktiviert: boolean;
}

function PrivatleistungModal({
  privatleistung,
  onClose,
  onSaved,
}: {
  privatleistung: Privatleistung | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!privatleistung;
  const [form, setForm] = useState<PrivatleistungFormData>({
    name: privatleistung?.name ?? "",
    description: privatleistung?.description ?? "",
    basePriceCents: privatleistung?.basePriceCents ?? 0,
    unitType: privatleistung?.unitType ?? "einsatz",
    timeMinutes: privatleistung?.timeMinutes ?? 0,
    isAktiviert: privatleistung?.isAktiviert ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof PrivatleistungFormData, value: string | number | boolean) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name || form.basePriceCents < 0) {
      setError("Name und Preis sind Pflichtfelder.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        basePriceCents: form.basePriceCents,
        unitType: form.unitType,
        timeMinutes: form.timeMinutes || null,
        isAktiviert: form.isAktiviert,
      };
      if (isEdit && privatleistung) {
        await apiClient.put(
          `/api/v1/settings/tenant/privatleistungen/${privatleistung.id}`,
          payload
        );
      } else {
        await apiClient.post("/api/v1/settings/tenant/privatleistungen", payload);
      }
      onSaved();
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
      title={isEdit ? "Privatleistung bearbeiten" : "Neue Privatleistung"}
      footer={
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="privatleistung-form" variant="primary" isLoading={saving}>
            {isEdit ? "Speichern" : "Anlegen"}
          </Button>
        </div>
      }
    >
      <form id="privatleistung-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Name"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="z.B. Haushaltsreinigung"
        />
        <div>
          <label
            htmlFor="pl-beschreibung"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Beschreibung (optional)
          </label>
          <textarea
            id="pl-beschreibung"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Optionale Beschreibung…"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Preis (in Euro)"
            type="number"
            value={form.basePriceCents ? (form.basePriceCents / 100).toString() : ""}
            onChange={(e) => set("basePriceCents", Math.round(Number(e.target.value) * 100))}
            placeholder="25.00"
          />
          <div>
            <label
              htmlFor="pl-unittype"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Einheit
            </label>
            <select
              id="pl-unittype"
              value={form.unitType}
              onChange={(e) =>
                set("unitType", e.target.value as PrivatleistungFormData["unitType"])
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="einsatz">Einsatz</option>
              <option value="stunde">Stunde</option>
              <option value="km">Kilometer</option>
            </select>
          </div>
        </div>
        <Input
          label="Dauer (Minuten, optional)"
          type="number"
          value={form.timeMinutes ? form.timeMinutes.toString() : ""}
          onChange={(e) => set("timeMinutes", Number(e.target.value) || 0)}
        />
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="pl-aktiviert"
            checked={form.isAktiviert}
            onChange={(e) => set("isAktiviert", e.target.checked)}
            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="pl-aktiviert" className="text-sm text-slate-700 dark:text-slate-300">
            Aktiviert
          </label>
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </form>
    </Modal>
  );
}

// ─── Tab 2: Leistungskataloge ─────────────────────────────────────────────────

function LeistungenTab({ onSaved }: { onSaved: (msg: string) => void }) {
  const [items, setItems] = useState<Leistungskomplex[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "XI" | "V" | "privat">("all");
  const [dirty, setDirty] = useState(false);
  const [privatleistungen, setPrivatleistungen] = useState<Privatleistung[]>([]);
  const [leistungsgrundlagen, setLeistungsgrundlagen] = useState<LeistungsgrundlagenConfig>({
    sgb_xi: true,
    sgb_v: true,
    privat: false,
  });
  const [showPrivatleistungModal, setShowPrivatleistungModal] = useState<Privatleistung | null>(
    null
  );
  const [privatleistungSaving, setPrivatleistungSaving] = useState(false);

  useEffect(() => {
    apiClient
      .get<Leistungskomplex[]>("/api/v1/settings/tenant/leistungskomplexe")
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));

    apiClient
      .get<Privatleistung[]>("/api/v1/settings/tenant/privatleistungen")
      .then(setPrivatleistungen)
      .catch(() => {});

    apiClient
      .get<{ leistungsgrundlagen?: LeistungsgrundlagenConfig }>("/api/v1/settings/tenant")
      .then((data) => {
        if (data.leistungsgrundlagen) {
          setLeistungsgrundlagen(data.leistungsgrundlagen);
        }
      })
      .catch(() => {});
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

  async function handleLeistungsgrundlagenSave() {
    setSaving(true);
    try {
      await apiClient.patch("/api/v1/settings/tenant/leistungsgrundlagen", leistungsgrundlagen);
      onSaved("Leistungsgrundlagen gespeichert");
    } catch {
    } finally {
      setSaving(false);
    }
  }

  function handlePrivatleistungSaved() {
    setShowPrivatleistungModal(null);
    apiClient
      .get<Privatleistung[]>("/api/v1/settings/tenant/privatleistungen")
      .then(setPrivatleistungen)
      .catch(() => {});
    onSaved("Privatleistung gespeichert");
  }

  async function handleDeletePrivatleistung(id: string) {
    if (!confirm("Privatleistung wirklich löschen?")) return;
    try {
      await apiClient.delete(`/api/v1/settings/tenant/privatleistungen/${id}`);
      setPrivatleistungen((prev) => prev.filter((p) => p.id !== id));
      onSaved("Privatleistung gelöscht");
    } catch {}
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
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            Leistungsgrundlagen-Profil
          </h2>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500 mb-3">
            Welche Leistungsarten bietet Ihr Pflegedienst an?
          </p>
          <div className="space-y-2 mb-3">
            {[
              { key: "sgb_xi" as const, label: "SGB XI – Pflegeversicherung" },
              { key: "sgb_v" as const, label: "SGB V – Krankenversicherung" },
              { key: "privat" as const, label: "Privatleistungen" },
            ].map((lg) => (
              <div key={lg.key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`lg-${lg.key}`}
                  checked={leistungsgrundlagen[lg.key]}
                  onChange={(e) =>
                    setLeistungsgrundlagen((prev) => ({ ...prev, [lg.key]: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor={`lg-${lg.key}`}
                  className="text-sm text-slate-700 dark:text-slate-300"
                >
                  {lg.label}
                </label>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mb-3">
            ℹ Aktivierte Leistungsgrundlagen bestimmen, welche Kataloge bei der
            Kostenvoranschlagserstellung verfügbar sind.
          </p>
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={saving}
              onClick={handleLeistungsgrundlagenSave}
            >
              Speichern
            </Button>
          </div>
        </CardContent>
      </Card>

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
          {(["all", "XI", "V", "privat"] as const).map((f) => (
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
              {f === "all" ? "Alle" : f === "privat" ? "Privat" : `SGB ${f}`}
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

      {leistungsgrundlagen.privat && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Privatleistungen
              </h2>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setShowPrivatleistungModal({} as Privatleistung)}
              >
                + Hinzufügen
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-500 mb-3">
              {privatleistungen.filter((p) => p.isAktiviert).length} aktiviert /{" "}
              {privatleistungen.length} gesamt
            </p>
            {privatleistungen.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-sm">
                Noch keine Privatleistungen hinterlegt.
              </div>
            ) : (
              <div className="space-y-2">
                {privatleistungen.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 px-4 py-3 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={p.isAktiviert}
                      onChange={async () => {
                        try {
                          await apiClient.put(`/api/v1/settings/tenant/privatleistungen/${p.id}`, {
                            ...p,
                            isAktiviert: !p.isAktiviert,
                          });
                          setPrivatleistungen((prev) =>
                            prev.map((item) =>
                              item.id === p.id ? { ...item, isAktiviert: !item.isAktiviert } : item
                            )
                          );
                        } catch {}
                      }}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
                          {p.name}
                        </p>
                        <span className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                          {formatPrice(p.basePriceCents, p.unitType)}
                        </span>
                      </div>
                      {p.description && (
                        <p className="text-xs text-slate-500 mt-1 truncate">{p.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPrivatleistungModal(p)}
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Bearbeiten
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePrivatleistung(p.id)}
                        className="text-xs text-red-600 dark:text-red-400 hover:underline"
                      >
                        Löschen
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {showPrivatleistungModal && (
        <PrivatleistungModal
          privatleistung={showPrivatleistungModal}
          onClose={() => setShowPrivatleistungModal(null)}
          onSaved={handlePrivatleistungSaved}
        />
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

interface LogbookFormData {
  date: string;
  startKm: string;
  endKm: string;
  purpose: string;
  driverName: string;
  from: string;
  to: string;
  notes: string;
}

function LogbookTable({
  vehicle,
  entries,
  onAdd,
  onEdit,
  onDelete,
}: {
  vehicle: Vehicle;
  entries: LogbookEntry[];
  onAdd: () => void;
  onEdit: (e: LogbookEntry) => void;
  onDelete: (e: LogbookEntry) => void;
}) {
  if (entries.length === 0) {
    return (
      <div className="py-8 text-center text-slate-400 text-sm">
        Noch keine Fahrten eingetragen.
        <div className="mt-2">
          <Button type="button" variant="primary" size="sm" onClick={onAdd}>
            Erste Fahrt eintragen
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              Datum
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              Strecke
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              km
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              Fahrer
            </th>
            <th className="text-left px-3 py-2 font-medium text-slate-600 dark:text-slate-400">
              Zweck
            </th>
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700 bg-white dark:bg-slate-900">
          {entries.map((entry) => (
            <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800">
              <td className="px-3 py-2 text-slate-900 dark:text-slate-50 whitespace-nowrap">
                {entry.date}
              </td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                {entry.from ? `${entry.from} → ${entry.to ?? ""}` : (entry.to ?? "—")}
              </td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400 font-mono text-xs">
                {entry.startKm} {entry.endKm ? `→ ${entry.endKm}` : ""}
              </td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">
                {entry.driverName ?? "—"}
              </td>
              <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{entry.purpose}</td>
              <td className="px-3 py-2 text-right space-x-2">
                <button
                  type="button"
                  onClick={() => onEdit(entry)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Bearbeiten
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry)}
                  className="text-xs text-red-600 dark:text-red-400 hover:underline ml-2"
                >
                  Löschen
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LogbookEntryModal({
  vehicle,
  entry,
  onClose,
  onSaved,
}: {
  vehicle: Vehicle;
  entry?: LogbookEntry | null;
  onClose: () => void;
  onSaved: (e: LogbookEntry) => void;
}) {
  const isEdit = !!entry;
  const getDateValue = (dateStr: string | undefined | null): string => {
    if (!dateStr) return new Date().toISOString().slice(0, 10);
    return dateStr.includes("T") ? dateStr.slice(0, 10) : dateStr;
  };

  const [form, setForm] = useState<LogbookFormData>({
    date: getDateValue(entry?.date),
    startKm: entry?.startKm?.toString() ?? "",
    endKm: entry?.endKm?.toString() ?? "",
    purpose: entry?.purpose ?? "",
    driverName: entry?.driverName ?? "",
    from: entry?.from ?? "",
    to: entry?.to ?? "",
    notes: entry?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof LogbookFormData, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.date || !form.startKm || !form.purpose) {
      setError("Datum, Abfahrt-km und Zweck sind Pflichtfelder.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        vehicleId: vehicle.id,
        date: form.date,
        startKm: Number(form.startKm),
        endKm: form.endKm ? Number(form.endKm) : null,
        purpose: form.purpose,
        driverName: form.driverName || null,
        from: form.from || null,
        to: form.to || null,
        notes: form.notes || null,
      };
      let result: LogbookEntry;
      if (isEdit && entry) {
        result = await apiClient.patch<LogbookEntry>(
          `/api/v1/vehicles/${vehicle.id}/logbook/${entry.id}`,
          payload
        );
      } else {
        result = await apiClient.post<LogbookEntry>(
          `/api/v1/vehicles/${vehicle.id}/logbook`,
          payload
        );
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
      title={isEdit ? "Fahrt bearbeiten" : "Neue Fahrt eintragen"}
      footer={
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="logbook-form" variant="primary" isLoading={saving}>
            {isEdit ? "Speichern" : "Eintragen"}
          </Button>
        </div>
      }
    >
      <form id="logbook-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Datum"
          type="date"
          value={form.date}
          onChange={(e) => set("date", e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Abfahrt-km"
            type="number"
            value={form.startKm}
            onChange={(e) => set("startKm", e.target.value)}
          />
          <Input
            label="Ankunft-km"
            type="number"
            value={form.endKm}
            onChange={(e) => set("endKm", e.target.value)}
          />
        </div>
        <Input
          label="Zweck"
          value={form.purpose}
          onChange={(e) => set("purpose", e.target.value)}
          placeholder="z.B. Patientenbesuch, Materiallieferung"
        />
        <Input
          label="Fahrer (optional)"
          value={form.driverName}
          onChange={(e) => set("driverName", e.target.value)}
          placeholder="Name des Fahrers"
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Von (Adresse, optional)"
            value={form.from}
            onChange={(e) => set("from", e.target.value)}
          />
          <Input
            label="Nach (Adresse, optional)"
            value={form.to}
            onChange={(e) => set("to", e.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="logbook-notes"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Notizen (optional)
          </label>
          <textarea
            id="logbook-notes"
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

interface DriverAssignmentFormData {
  driverName: string;
  assignedFrom: string;
  notes: string;
}

function DriverAssignmentModal({
  vehicle,
  onClose,
  onSaved,
}: {
  vehicle: Vehicle;
  onClose: () => void;
  onSaved: (a: DriverAssignment) => void;
}) {
  const [form, setForm] = useState<DriverAssignmentFormData>({
    driverName: "",
    assignedFrom: new Date().toISOString().slice(0, 10),
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof DriverAssignmentFormData, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.driverName || !form.assignedFrom) {
      setError("Fahrer und Datum sind Pflichtfelder.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        vehicleId: vehicle.id,
        driverName: form.driverName,
        assignedFrom: form.assignedFrom,
        notes: form.notes || null,
      };
      const result = await apiClient.post<DriverAssignment>(
        `/api/v1/vehicles/${vehicle.id}/drivers`,
        payload
      );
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
      title={`Fahrer zuweisen: ${vehicle.name}`}
      footer={
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="driver-form" variant="primary" isLoading={saving}>
            Zuweisen
          </Button>
        </div>
      }
    >
      <form id="driver-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Fahrer"
          value={form.driverName}
          onChange={(e) => set("driverName", e.target.value)}
          placeholder="Name des Fahrers"
        />
        <Input
          label="Ab Datum"
          type="date"
          value={form.assignedFrom}
          onChange={(e) => set("assignedFrom", e.target.value)}
        />
        <div>
          <label
            htmlFor="driver-notes"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Notiz (optional)
          </label>
          <textarea
            id="driver-notes"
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

function Logbook({
  vehicle,
  onToast,
}: {
  vehicle: Vehicle;
  onToast: (msg: string) => void;
}) {
  const [entries, setEntries] = useState<LogbookEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEntryModal, setShowEntryModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<LogbookEntry | null>(null);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const loadEntries = useCallback(() => {
    setLoading(true);
    apiClient
      .get<LogbookEntry[]>(`/api/v1/vehicles/${vehicle.id}/logbook`)
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [vehicle.id]);

  useEffect(() => {
    if (expanded) {
      loadEntries();
    }
  }, [expanded, loadEntries]);

  function handleAddEntry() {
    setEditingEntry(null);
    setShowEntryModal(true);
  }

  function handleEditEntry(entry: LogbookEntry) {
    setEditingEntry(entry);
    setShowEntryModal(true);
  }

  function handleEntrySaved(entry: LogbookEntry) {
    setEntries((prev) => {
      const idx = prev.findIndex((e) => e.id === entry.id);
      return idx >= 0 ? prev.map((e, i) => (i === idx ? entry : e)) : [entry, ...prev];
    });
    setShowEntryModal(false);
    onToast("Fahrtenbucheintrag gespeichert");
  }

  async function handleDeleteEntry(entry: LogbookEntry) {
    if (!confirm("Fahrtenbucheintrag wirklich löschen?")) return;
    try {
      await apiClient.delete(`/api/v1/vehicles/${vehicle.id}/logbook/${entry.id}`);
      setEntries((prev) => prev.filter((e) => e.id !== entry.id));
      onToast("Fahrtenbucheintrag gelöscht");
    } catch {
      // handle error
    }
  }

  function handleDriverAssigned() {
    setShowDriverModal(false);
    onToast("Fahrer zugewiesen");
  }

  const currentDriver = vehicle.currentDriver;

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-slate-800">
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            aria-label={expanded ? "Fahrtenbuch einklappen" : "Fahrtenbuch ausklappen"}
          >
            <svg
              className={`w-5 h-5 transition-transform ${expanded ? "rotate-90" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <span className="font-medium text-slate-900 dark:text-slate-50">Fahrtenbuch</span>
          {currentDriver && (
            <span className="text-xs text-slate-500">
              Aktueller Fahrer: <span className="font-medium">{currentDriver}</span>
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowDriverModal(true)}
          >
            Fahrer zuweisen
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={handleAddEntry}>
            Fahrt eintragen
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="bg-white dark:bg-slate-900">
          {loading ? (
            <div className="py-8 text-center text-slate-400 text-sm">Lädt…</div>
          ) : (
            <LogbookTable
              vehicle={vehicle}
              entries={entries}
              onAdd={handleAddEntry}
              onEdit={handleEditEntry}
              onDelete={handleDeleteEntry}
            />
          )}
        </div>
      )}

      {(showEntryModal || editingEntry) && (
        <LogbookEntryModal
          vehicle={vehicle}
          entry={editingEntry}
          onClose={() => {
            setShowEntryModal(false);
            setEditingEntry(null);
          }}
          onSaved={handleEntrySaved}
        />
      )}

      {showDriverModal && (
        <DriverAssignmentModal
          vehicle={vehicle}
          onClose={() => setShowDriverModal(false)}
          onSaved={handleDriverAssigned}
        />
      )}
    </div>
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
            {(["pkw", "e_pkw", "transporter", "kleinbus", "roller", "other"] as const).map((t) => (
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
  const [toast, setToast] = useState<string | null>(null);
  const [expandedVehicleId, setExpandedVehicleId] = useState<string | null>(null);
  const [logbooks, setLogbooks] = useState<Record<string, LogbookEntry[]>>({});
  const [driverHistories, setDriverHistories] = useState<Record<string, DriverAssignment[]>>({});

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
          startKm: 12000,
          endKm: 12045,
          purpose: "Patientenfahrt Müller",
          driverName: "Max Mustermann",
          from: "Büro",
          to: "Patient Musterstraße",
        },
        {
          id: "2",
          date: "2026-05-09",
          startKm: 11960,
          endKm: 12000,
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

  const clearToast = useCallback(() => setToast(null), []);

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
          {vehicles.map((v) => (
            <div
              key={v.id}
              className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            >
              <div className="overflow-x-auto bg-white dark:bg-slate-900">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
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
                        {v.currentDriver ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <VehicleStatusBadge status={v.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setModalVehicle(v)}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Bearbeiten
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <Logbook vehicle={v} onToast={setToast} />
            </div>
          ))}
        </div>
      )}

      {modalVehicle !== null && (
        <VehicleModal
          vehicle={modalVehicle === "new" ? null : modalVehicle}
          onClose={() => setModalVehicle(null)}
          onSaved={handleSaved}
        />
      )}

      {toast && <Toast message={toast} onDone={clearToast} />}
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
