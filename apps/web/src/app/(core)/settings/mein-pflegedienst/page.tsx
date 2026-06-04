"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { AddressAutocomplete } from "@/components/molecules/AddressAutocomplete";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Modal } from "@/components/molecules/Modal";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { apiClient } from "@/lib/api/client";
import { type VehicleDriverAssignment, type VehicleLogbookEntry, tourAPI } from "@/lib/api/tours";
import { useCallback, useEffect, useState } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface LeistungsgrundlagenConfig {
  sgb_xi: boolean;
  sgb_v: boolean;
  privat: boolean;
  sgb_xi_45b?: boolean;
  sapv?: boolean;
  aki?: boolean;
}

interface SapvVertrag {
  id: string;
  kvRegion: string;
  vertragsnummer: string;
  gueltigVon: string;
  gueltigBis: string | null;
  tagessatzCents: number;
}

interface AkiVertrag {
  id: string;
  kasseIkNummer: string;
  kasseName: string;
  vertragsnummer: string;
  gueltigVon: string;
  gueltigBis: string | null;
  stundensatzCents: number;
}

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
  basePriceCents: number;
  timeMinutes: number;
  isAktiviert: boolean;
  customTimeMinutes: number | null;
  effectiveTimeMinutes: number;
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

interface Vehicle {
  id: string;
  name: string;
  licensePlate?: string | null;
  type: "pkw" | "e_pkw" | "transporter" | "kleinbus" | "roller" | "other";
  status: "active" | "inactive" | "in_maintenance";
  capacityPersons: number;
  notes?: string | null;
}

interface PunktwerteEintrag {
  id: string;
  bundesland: string;
  sgbTyp: "XI" | "V";
  punktwertCentX10000: number;
  gueltigAb: string;
  gueltigBis: string | null;
  createdAt: string;
}

interface PunktwerteFormData {
  bundesland: string;
  sgbTyp: "XI" | "V";
  punktwertEur: string;
  gueltigAb: string;
}

type Tab = "organisation" | "leistungen" | "fuhrpark";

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
  { key: "fuhrpark", label: "Fuhrparkverwaltung" },
];

function TabBar({ active, onChange }: { active: Tab; onChange: (t: Tab) => void }) {
  return (
    <div className="flex border-b border-gray-200 dark:border-gray-700">
      {TABS.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px ${
            active === tab.key
              ? "border-[var(--brand-ink)] text-[var(--brand-ink)] dark:text-gray-400 dark:border-gray-400"
              : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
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
  onTenantUpdate,
}: {
  tenant: TenantData | null;
  onSaved: (msg: string) => void;
  onTenantUpdate: (updatedTenant: TenantData) => void;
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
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

    const errors: Record<string, string | undefined> = {};
    if (!form.name) errors.name = "Dieses Feld ist erforderlich";
    if (!form.ikNummer) errors.ikNummer = "Dieses Feld ist erforderlich";
    if (!form.strasseHausnummer) errors.strasseHausnummer = "Dieses Feld ist erforderlich";
    if (!form.plzOrt) errors.plzOrt = "Dieses Feld ist erforderlich";
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const response = await apiClient.put<TenantData>("/api/v1/settings/tenant/config", {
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
      onTenantUpdate(response);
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
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">Pflegedienst</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 mb-4">
            <div className="space-y-1">
              <label
                htmlFor="form-name"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Name <span className="text-red-600">*</span>
              </label>
              <Input
                id="form-name"
                value={form.name}
                onChange={(e) => {
                  set("name", e.target.value);
                  if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: undefined });
                }}
                placeholder="Pflegedienst Name"
              />
              {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-gray-500">Bundesland</p>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-50">
                {tenant?.bundesland ?? "–"}
              </p>
              <p className="text-xs text-gray-400 mt-1">Änderung über Support</p>
            </div>
            <div className="space-y-1">
              <label
                htmlFor="form-ik-nummer"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                IK-Nummer <span className="text-red-600">*</span>
              </label>
              <Input
                id="form-ik-nummer"
                value={form.ikNummer}
                onChange={(e) => {
                  setWithIkValidation(e.target.value);
                  if (fieldErrors.ikNummer) setFieldErrors({ ...fieldErrors, ikNummer: undefined });
                }}
                placeholder="123456789"
                maxLength={9}
              />
              {ikError && <p className="text-xs text-red-600 mt-1">{ikError}</p>}
              {fieldErrors.ikNummer && !ikError && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.ikNummer}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">Kontaktdaten</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="form-strasse-hausnummer"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Straße & Hausnummer <span className="text-red-600">*</span>
              </label>
              <AddressAutocomplete
                inputId="form-strasse-hausnummer"
                value={form.strasseHausnummer}
                inputClass="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                placeholder="Musterstraße 1"
                onChange={(value) => {
                  set("strasseHausnummer", value);
                  if (fieldErrors.strasseHausnummer)
                    setFieldErrors({
                      ...fieldErrors,
                      strasseHausnummer: undefined,
                    });
                }}
                onSelect={(address) => {
                  const fullStreet = `${address.street} ${address.houseNumber}`.trim();
                  const plzOrtValue = `${address.postalCode} ${address.city}`.trim();
                  setForm((f) => ({
                    ...f,
                    strasseHausnummer: fullStreet,
                    plzOrt: plzOrtValue,
                  }));
                }}
              />
              {fieldErrors.strasseHausnummer && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.strasseHausnummer}</p>
              )}
            </div>
            <div className="space-y-1">
              <label
                htmlFor="form-plz-ort"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                PLZ & Ort <span className="text-red-600">*</span>
              </label>
              <Input
                id="form-plz-ort"
                value={form.plzOrt}
                onChange={(e) => {
                  set("plzOrt", e.target.value);
                  if (fieldErrors.plzOrt) setFieldErrors({ ...fieldErrors, plzOrt: undefined });
                }}
                placeholder="12345 Musterstadt"
              />
              {fieldErrors.plzOrt && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.plzOrt}</p>
              )}
            </div>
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
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">Logo</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {form.logoUrl && (
              <img
                src={form.logoUrl}
                alt="Logo-Vorschau"
                className="h-16 w-auto object-contain rounded border border-gray-200 dark:border-gray-700 p-1"
              />
            )}
            <label className="block">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Logo hochladen (PNG, JPG, SVG — max. 5 MB)
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/svg+xml"
                onChange={handleLogoFileChange}
                disabled={logoUploading}
                className="mt-1 block w-full text-sm text-gray-500 file:mr-3 file:rounded file:border-0 file:bg-gray-100 file:px-3 file:py-1 file:text-sm file:font-medium file:text-gray-700 hover:file:bg-gray-200 dark:file:bg-gray-700 dark:file:text-gray-300 disabled:opacity-50"
              />
            </label>
            {logoUploading && <p className="text-sm text-gray-500">Wird hochgeladen…</p>}
            {logoUploadError && <p className="text-sm text-red-600">{logoUploadError}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">Datenschutz</h2>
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
        <Button type="submit" variant="primary" size="md" isLoading={saving}>
          Speichern
        </Button>
      </div>
    </form>
  );
}

// ─── Privatleistungen helpers ────────────────────────────────────────────────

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
  const isEdit = !!privatleistung?.id;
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
            {isEdit ? "Speichern" : "+ Privatleistung"}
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
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Beschreibung (optional)
          </label>
          <textarea
            id="pl-beschreibung"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] resize-none"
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
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Einheit
            </label>
            <select
              id="pl-unittype"
              value={form.unitType}
              onChange={(e) =>
                set("unitType", e.target.value as PrivatleistungFormData["unitType"])
              }
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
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
        <ToggleSwitch
          checked={form.isAktiviert}
          onCheckedChange={(checked) => set("isAktiviert", checked)}
          label="Aktiviert"
        />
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
    sgb_xi_45b: false,
    sapv: false,
    aki: false,
  });
  const [sapvVertraege, setSapvVertraege] = useState<SapvVertrag[]>([]);
  const [akiVertraege, setAkiVertraege] = useState<AkiVertrag[]>([]);
  const [showSapvForm, setShowSapvForm] = useState(false);
  const [showAkiForm, setShowAkiForm] = useState(false);
  const [sapvForm, setSapvForm] = useState({
    kvRegion: "",
    vertragsnummer: "",
    gueltigVon: "",
    gueltigBis: "",
    tagessatzEur: "",
  });
  const [akiForm, setAkiForm] = useState({
    kasseIkNummer: "",
    kasseName: "",
    vertragsnummer: "",
    gueltigVon: "",
    gueltigBis: "",
    stundensatzEur: "",
  });
  const [savingVertrag, setSavingVertrag] = useState(false);
  const [showPrivatleistungModal, setShowPrivatleistungModal] = useState<Privatleistung | null>(
    null
  );
  const [showPunktwertDialog, setShowPunktwertDialog] = useState(false);
  const [punktwerteRefresh, setPunktwerteRefresh] = useState(0);
  const [editingLkId, setEditingLkId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState<string>("");
  const [showBottomSheet, setShowBottomSheet] = useState(false);
  const [selectedLk, setSelectedLk] = useState<Leistungskomplex | null>(null);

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
      .get<{ leistungsgrundlagen?: unknown }>("/api/v1/settings/tenant")
      .then((data) => {
        if (data.leistungsgrundlagen) {
          const raw = data.leistungsgrundlagen as unknown;
          if (Array.isArray(raw)) {
            const arr = raw as string[];
            setLeistungsgrundlagen({
              sgb_xi: arr.includes("sgb_xi"),
              sgb_v: arr.includes("sgb_v"),
              privat: arr.includes("privat"),
              sgb_xi_45b: arr.includes("sgb_xi_45b"),
              sapv: arr.includes("sapv"),
              aki: arr.includes("aki"),
            });
          } else {
            setLeistungsgrundlagen(data.leistungsgrundlagen as LeistungsgrundlagenConfig);
          }
        }
      })
      .catch(() => {});

    apiClient
      .get<SapvVertrag[]>("/api/v1/settings/tenant/sapv-vertraege")
      .then(setSapvVertraege)
      .catch(() => {});

    apiClient
      .get<AkiVertrag[]>("/api/v1/settings/tenant/aki-vertraege")
      .then(setAkiVertraege)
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
      await apiClient.patch("/api/v1/settings/tenant/leistungskomplexe", {
        aktivierteLkIds,
      });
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
      const lgArray: string[] = [
        ...(leistungsgrundlagen.sgb_xi ? ["sgb_xi"] : []),
        ...(leistungsgrundlagen.sgb_v ? ["sgb_v"] : []),
        ...(leistungsgrundlagen.privat ? ["privat"] : []),
        ...(leistungsgrundlagen.sgb_xi_45b ? ["sgb_xi_45b"] : []),
        ...(leistungsgrundlagen.sapv ? ["sapv"] : []),
        ...(leistungsgrundlagen.aki ? ["aki"] : []),
      ];
      await apiClient.patch("/api/v1/settings/tenant/leistungsgrundlagen", {
        leistungsgrundlagen: lgArray,
      });
      onSaved("Leistungsgrundlagen gespeichert");
    } catch {
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSapvVertrag(e: React.FormEvent) {
    e.preventDefault();
    setSavingVertrag(true);
    try {
      const newVertrag = await apiClient.post<SapvVertrag>(
        "/api/v1/settings/tenant/sapv-vertraege",
        {
          kvRegion: sapvForm.kvRegion,
          vertragsnummer: sapvForm.vertragsnummer,
          gueltigVon: sapvForm.gueltigVon,
          gueltigBis: sapvForm.gueltigBis || null,
          tagessatzCents: Math.round(Number(sapvForm.tagessatzEur.replace(",", ".")) * 100),
        }
      );
      setSapvVertraege((prev) => [...prev, newVertrag]);
      setSapvForm({
        kvRegion: "",
        vertragsnummer: "",
        gueltigVon: "",
        gueltigBis: "",
        tagessatzEur: "",
      });
      setShowSapvForm(false);
      onSaved("SAPV-Vertrag hinzugefügt");
    } catch {
    } finally {
      setSavingVertrag(false);
    }
  }

  async function handleDeleteSapvVertrag(id: string) {
    if (!confirm("SAPV-Vertrag wirklich löschen?")) return;
    try {
      await apiClient.delete(`/api/v1/settings/tenant/sapv-vertraege/${id}`);
      setSapvVertraege((prev) => prev.filter((v) => v.id !== id));
      onSaved("SAPV-Vertrag gelöscht");
    } catch {}
  }

  async function handleAddAkiVertrag(e: React.FormEvent) {
    e.preventDefault();
    setSavingVertrag(true);
    try {
      const newVertrag = await apiClient.post<AkiVertrag>("/api/v1/settings/tenant/aki-vertraege", {
        kasseIkNummer: akiForm.kasseIkNummer,
        kasseName: akiForm.kasseName,
        vertragsnummer: akiForm.vertragsnummer,
        gueltigVon: akiForm.gueltigVon,
        gueltigBis: akiForm.gueltigBis || null,
        stundensatzCents: Math.round(Number(akiForm.stundensatzEur.replace(",", ".")) * 100),
      });
      setAkiVertraege((prev) => [...prev, newVertrag]);
      setAkiForm({
        kasseIkNummer: "",
        kasseName: "",
        vertragsnummer: "",
        gueltigVon: "",
        gueltigBis: "",
        stundensatzEur: "",
      });
      setShowAkiForm(false);
      onSaved("AKI-Vertrag hinzugefügt");
    } catch {
    } finally {
      setSavingVertrag(false);
    }
  }

  async function handleDeleteAkiVertrag(id: string) {
    if (!confirm("AKI-Vertrag wirklich löschen?")) return;
    try {
      await apiClient.delete(`/api/v1/settings/tenant/aki-vertraege/${id}`);
      setAkiVertraege((prev) => prev.filter((v) => v.id !== id));
      onSaved("AKI-Vertrag gelöscht");
    } catch {}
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
    const matchLeistungsgrundlage =
      lk.sgbType === "XI" ? leistungsgrundlagen.sgb_xi : leistungsgrundlagen.sgb_v;
    return matchSearch && matchFilter && matchLeistungsgrundlage;
  });

  const aktiviert = items.filter((lk) => lk.isAktiviert).length;

  async function handleTimeChange(lkId: string, newValue: number | null) {
    const originalItem = items.find((item) => item.id === lkId);
    if (!originalItem) return;

    const originalEffectiveTime = originalItem.effectiveTimeMinutes;
    const originalCustomTime = originalItem.customTimeMinutes;

    setItems((prev) =>
      prev.map((item) => {
        if (item.id === lkId) {
          return {
            ...item,
            customTimeMinutes: newValue,
            effectiveTimeMinutes: newValue ?? item.timeMinutes,
          };
        }
        return item;
      })
    );

    try {
      await apiClient.patch(`/api/v1/settings/tenant/leistungskomplexe/${lkId}/time`, {
        customTimeMinutes: newValue,
      });
      onSaved(newValue === null ? "Zeitvorgabe zurückgesetzt" : "Zeitvorgabe aktualisiert");
    } catch (error) {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id === lkId) {
            return {
              ...item,
              customTimeMinutes: originalCustomTime,
              effectiveTimeMinutes: originalEffectiveTime,
            };
          }
          return item;
        })
      );
    }
  }

  function handleEditClick(lk: Leistungskomplex) {
    setSelectedLk(lk);
    setEditingValue(lk.customTimeMinutes?.toString() ?? "");
    setEditingLkId(lk.id);
  }

  function handleEditSave() {
    if (editingLkId) {
      const newValue =
        editingValue.trim() === "" ? null : Number.parseInt(editingValue, 10) || null;
      handleTimeChange(editingLkId, newValue);
      setEditingLkId(null);
      setEditingValue("");
    }
  }

  function handleEditCancel() {
    setEditingLkId(null);
    setEditingValue("");
  }

  function handleResetClick(lk: Leistungskomplex) {
    handleTimeChange(lk.id, null);
  }

  function handleMobileSave() {
    if (selectedLk) {
      const newValue =
        editingValue.trim() === "" ? null : Number.parseInt(editingValue, 10) || null;
      handleTimeChange(selectedLk.id, newValue);
      setShowBottomSheet(false);
      setSelectedLk(null);
    }
  }

  function handleMobileOpen(lk: Leistungskomplex) {
    setSelectedLk(lk);
    setEditingValue(lk.customTimeMinutes?.toString() ?? "");
    setShowBottomSheet(true);
  }

  function handleMobileClose() {
    setShowBottomSheet(false);
    setSelectedLk(null);
    setEditingValue("");
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">
            Leistungsgrundlagen-Profil
          </h2>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500 mb-3">
            Welche Leistungsarten bietet Ihr Pflegedienst an?
          </p>
          <div className="space-y-2 mb-3">
            {[
              { key: "sgb_xi" as const, label: "SGB XI – Pflegeversicherung" },
              { key: "sgb_v" as const, label: "SGB V – Krankenversicherung" },
              { key: "privat" as const, label: "Privatleistungen" },
              { key: "sgb_xi_45b" as const, label: "§45b SGB XI (Entlastungsbetrag €125/Monat)" },
              {
                key: "sapv" as const,
                label: "SAPV §37b SGB V (Spezialisierte Palliativversorgung)",
              },
              { key: "aki" as const, label: "AKI §37c SGB V (Außerklinische Intensivpflege)" },
            ].map((lg) => (
              <div key={lg.key} className="flex items-center gap-3">
                <ToggleSwitch
                  checked={leistungsgrundlagen[lg.key] ?? false}
                  onCheckedChange={() =>
                    setLeistungsgrundlagen((prev) => ({
                      ...prev,
                      [lg.key]: !prev[lg.key],
                    }))
                  }
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">{lg.label}</span>
              </div>
            ))}
          </div>

          {leistungsgrundlagen.sapv && (
            <div className="mt-4 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  SAPV-Verträge
                </span>
                <button
                  type="button"
                  onClick={() => setShowSapvForm((v) => !v)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Vertrag hinzufügen
                </button>
              </div>
              {showSapvForm && (
                <form
                  onSubmit={handleAddSapvVertrag}
                  className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="KV-Region"
                      value={sapvForm.kvRegion}
                      onChange={(e) => setSapvForm((f) => ({ ...f, kvRegion: e.target.value }))}
                      placeholder="z.B. Bayern"
                    />
                    <Input
                      label="Vertragsnummer"
                      value={sapvForm.vertragsnummer}
                      onChange={(e) =>
                        setSapvForm((f) => ({ ...f, vertragsnummer: e.target.value }))
                      }
                    />
                    <Input
                      label="Gültig von"
                      type="date"
                      value={sapvForm.gueltigVon}
                      onChange={(e) => setSapvForm((f) => ({ ...f, gueltigVon: e.target.value }))}
                    />
                    <Input
                      label="Gültig bis (opt.)"
                      type="date"
                      value={sapvForm.gueltigBis}
                      onChange={(e) => setSapvForm((f) => ({ ...f, gueltigBis: e.target.value }))}
                    />
                    <Input
                      label="Tagessatz (€)"
                      type="number"
                      value={sapvForm.tagessatzEur}
                      onChange={(e) => setSapvForm((f) => ({ ...f, tagessatzEur: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowSapvForm(false)}
                    >
                      Abbrechen
                    </Button>
                    <Button type="submit" variant="primary" size="sm" isLoading={savingVertrag}>
                      Speichern
                    </Button>
                  </div>
                </form>
              )}
              <div className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
                {sapvVertraege.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    Kein SAPV-Vertrag hinterlegt.{" "}
                    <button
                      type="button"
                      onClick={() => setShowSapvForm(true)}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Vertrag hinzufügen →
                    </button>
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            KV-Region
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Vertragsnummer
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Gültig von
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Gültig bis
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Tagessatz (€)
                          </th>
                          <th className="py-2" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {sapvVertraege.map((v) => (
                          <tr key={v.id}>
                            <td className="py-2 pr-3 text-slate-900 dark:text-slate-50">
                              {v.kvRegion}
                            </td>
                            <td className="py-2 pr-3 font-mono text-slate-700 dark:text-slate-300">
                              {v.vertragsnummer}
                            </td>
                            <td className="py-2 pr-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {v.gueltigVon}
                            </td>
                            <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">
                              {v.gueltigBis ?? "—"}
                            </td>
                            <td className="py-2 pr-3 text-slate-900 dark:text-slate-50">
                              {(v.tagessatzCents / 100).toFixed(2).replace(".", ",")} €
                            </td>
                            <td className="py-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteSapvVertrag(v.id)}
                                className="text-xs text-red-600 dark:text-red-400 hover:underline"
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
            </div>
          )}

          {leistungsgrundlagen.aki && (
            <div className="mt-4 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  AKI-Verträge
                </span>
                <button
                  type="button"
                  onClick={() => setShowAkiForm((v) => !v)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Vertrag hinzufügen
                </button>
              </div>
              {showAkiForm && (
                <form
                  onSubmit={handleAddAkiVertrag}
                  className="px-4 py-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Krankenkasse IK-Nummer"
                      value={akiForm.kasseIkNummer}
                      onChange={(e) => setAkiForm((f) => ({ ...f, kasseIkNummer: e.target.value }))}
                      placeholder="123456789"
                    />
                    <Input
                      label="Krankenkasse Name"
                      value={akiForm.kasseName}
                      onChange={(e) => setAkiForm((f) => ({ ...f, kasseName: e.target.value }))}
                      placeholder="AOK Bayern"
                    />
                    <Input
                      label="Vertragsnummer"
                      value={akiForm.vertragsnummer}
                      onChange={(e) =>
                        setAkiForm((f) => ({ ...f, vertragsnummer: e.target.value }))
                      }
                    />
                    <Input
                      label="Gültig von"
                      type="date"
                      value={akiForm.gueltigVon}
                      onChange={(e) => setAkiForm((f) => ({ ...f, gueltigVon: e.target.value }))}
                    />
                    <Input
                      label="Gültig bis (opt.)"
                      type="date"
                      value={akiForm.gueltigBis}
                      onChange={(e) => setAkiForm((f) => ({ ...f, gueltigBis: e.target.value }))}
                    />
                    <Input
                      label="Stundensatz (€)"
                      type="number"
                      value={akiForm.stundensatzEur}
                      onChange={(e) =>
                        setAkiForm((f) => ({ ...f, stundensatzEur: e.target.value }))
                      }
                      placeholder="0.00"
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowAkiForm(false)}
                    >
                      Abbrechen
                    </Button>
                    <Button type="submit" variant="primary" size="sm" isLoading={savingVertrag}>
                      Speichern
                    </Button>
                  </div>
                </form>
              )}
              <div className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700">
                {akiVertraege.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    Kein AKI-Vertrag hinterlegt.{" "}
                    <button
                      type="button"
                      onClick={() => setShowAkiForm(true)}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Vertrag hinzufügen →
                    </button>
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700">
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Krankenkasse (IK + Name)
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Vertragsnummer
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Gültig von
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Gültig bis
                          </th>
                          <th className="text-left py-2 pr-3 font-medium text-slate-600 dark:text-slate-400 text-xs">
                            Stundensatz (€)
                          </th>
                          <th className="py-2" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {akiVertraege.map((v) => (
                          <tr key={v.id}>
                            <td className="py-2 pr-3 text-slate-900 dark:text-slate-50">
                              {v.kasseIkNummer} – {v.kasseName}
                            </td>
                            <td className="py-2 pr-3 font-mono text-slate-700 dark:text-slate-300">
                              {v.vertragsnummer}
                            </td>
                            <td className="py-2 pr-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {v.gueltigVon}
                            </td>
                            <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">
                              {v.gueltigBis ?? "—"}
                            </td>
                            <td className="py-2 pr-3 text-slate-900 dark:text-slate-50">
                              {(v.stundensatzCents / 100).toFixed(2).replace(".", ",")} €
                            </td>
                            <td className="py-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteAkiVertrag(v.id)}
                                className="text-xs text-red-600 dark:text-red-400 hover:underline"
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
            </div>
          )}
          <p className="text-xs text-gray-500 mb-3">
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
        <p className="text-sm text-gray-500">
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
          {(["all", "XI", "V", "privat"] as const).map((f) => {
            const isActive = filter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${
                  isActive
                    ? "bg-[var(--pill-active-bg)] text-[var(--brand-ink)] border-[var(--pill-active-border)]"
                    : "bg-[var(--pill-inactive-bg)] text-slate-600 border-[var(--pill-inactive-border)] hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {f === "all" ? (
                  "Alle"
                ) : f === "privat" ? (
                  "Privat"
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <span className="font-semibold">§</span>
                    <span>SGB {f}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-gray-400 text-sm">
          Keine Leistungskomplexe gefunden
        </div>
      ) : (
        <div className="divide-y divide-gray-200 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          {filtered.map((lk) => {
            const isEditing = editingLkId === lk.id;
            const isDisabled = !lk.isAktiviert;

            return (
              <div
                key={lk.id}
                className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <ToggleSwitch checked={lk.isAktiviert} onCheckedChange={() => toggleLk(lk.id)} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-gray-500">{lk.lkNumber}</span>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium border ${
                        lk.sgbType === "XI"
                          ? "border-[var(--lg-sgb11)] text-[var(--lg-sgb11)]"
                          : "border-[var(--lg-sgb5)] text-[var(--lg-sgb5)]"
                      }`}
                    >
                      <span className="font-semibold mr-0.5">§</span>
                      SGB {lk.sgbType}
                    </span>
                  </div>
                  <p className="text-sm text-gray-900 dark:text-gray-50 truncate">{lk.name}</p>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-gray-500 flex-wrap">
                    <div className="flex items-center gap-1">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onBlur={handleEditSave}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleEditSave();
                            if (e.key === "Escape") handleEditCancel();
                          }}
                          className="w-16 px-1 py-0.5 border border-[var(--brand-ink)] rounded text-gray-900 dark:text-gray-50 bg-white dark:bg-gray-800 focus:outline-none focus:ring-1 focus:ring-[var(--brand-ink)]"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (isDisabled) return;
                            if (typeof window !== "undefined" && window.innerWidth >= 768) {
                              handleEditClick(lk);
                            } else {
                              handleMobileOpen(lk);
                            }
                          }}
                          className={`hover:text-[var(--brand-ink)] dark:hover:text-gray-400 transition-colors ${
                            isDisabled ? "cursor-not-allowed opacity-50" : ""
                          }`}
                          disabled={isDisabled}
                        >
                          {lk.effectiveTimeMinutes} min
                        </button>
                      )}
                      {lk.customTimeMinutes !== null && (
                        <button
                          type="button"
                          onClick={() => handleResetClick(lk)}
                          className="text-gray-400 hover:text-[var(--brand-ink)] dark:hover:text-gray-400 transition-colors"
                          title="Auf Zentral-Wert zurücksetzen"
                          aria-label="Auf Zentral-Wert zurücksetzen"
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                    <span>{(lk.basePriceCents / 100).toFixed(2).replace(".", ",")} €</span>
                    {lk.description && <span className="truncate">{lk.description}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {leistungsgrundlagen.privat && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                Privatleistungen
              </h2>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setShowPrivatleistungModal({} as Privatleistung)}
              >
                + Privatleistung
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500 mb-3">
              {privatleistungen.filter((p) => p.isAktiviert).length} aktiviert /{" "}
              {privatleistungen.length} gesamt
            </p>
            {privatleistungen.length === 0 ? (
              <div className="py-8 text-center text-gray-400 text-sm">
                Noch keine Privatleistungen hinterlegt.
              </div>
            ) : (
              <div className="space-y-2">
                {privatleistungen.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                  >
                    <ToggleSwitch
                      checked={p.isAktiviert}
                      onCheckedChange={async () => {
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
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-50">
                          {p.name}
                        </p>
                        <span className="text-sm font-semibold text-[var(--brand-ink)] dark:text-gray-400">
                          {formatPrice(p.basePriceCents, p.unitType)}
                        </span>
                      </div>
                      {p.description && (
                        <p className="text-xs text-gray-500 mt-1 truncate">{p.description}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowPrivatleistungModal(p)}
                        className="text-xs text-[var(--brand-ink)] dark:text-gray-400 hover:underline"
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

      {showBottomSheet && selectedLk && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={handleMobileClose}
            onKeyDown={(e) => {
              if (e.key === "Escape") handleMobileClose();
            }}
            role="button"
            tabIndex={0}
          />
          <div className="absolute bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-xl p-4 max-h-[90vh] overflow-y-auto">
            <div className="w-12 h-1 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-1">
              Zeitvorgabe bearbeiten
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {selectedLk.lkNumber} – {selectedLk.name}
            </p>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="time-input"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                >
                  Zeit in Minuten
                </label>
                <input
                  id="time-input"
                  type="number"
                  value={editingValue}
                  onChange={(e) => setEditingValue(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                  placeholder={selectedLk.timeMinutes.toString()}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Zentral-Wert: {selectedLk.timeMinutes} min
                  {selectedLk.customTimeMinutes !== null && (
                    <span> (Überschrieben: {selectedLk.customTimeMinutes} min)</span>
                  )}
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleMobileClose}
                  className="flex-1"
                >
                  Abbrechen
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  onClick={handleMobileSave}
                  className="flex-1"
                >
                  Speichern
                </Button>
              </div>

              {selectedLk.customTimeMinutes !== null && (
                <button
                  type="button"
                  onClick={() => {
                    handleResetClick(selectedLk);
                    handleMobileClose();
                  }}
                  className="w-full text-sm text-red-600 dark:text-red-400 hover:underline py-2"
                >
                  Auf Zentral-Wert zurücksetzen
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── Punktwerte ─── */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">Punktwerte</h3>
            <p className="text-sm text-muted-foreground">
              Bundesland-spezifische Punktwerte für die Abrechnung
            </p>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setShowPunktwertDialog(true)}
          >
            + Punktwert hinzufügen
          </Button>
        </div>
        <PunktwerteSection onSaved={onSaved} refreshTrigger={punktwerteRefresh} />
        <PunktwerteDialog
          isOpen={showPunktwertDialog}
          onClose={() => setShowPunktwertDialog(false)}
          onSaved={() => {
            setShowPunktwertDialog(false);
            setPunktwerteRefresh((n) => n + 1);
            onSaved("Punktwert hinzugefügt");
          }}
        />
      </div>
    </div>
  );
}

// ─── Tab 3: Punktwerte ────────────────────────────────────────────────────────

function formatPunktwert(centX10000: number): string {
  const euro = centX10000 / 10000;
  return new Intl.NumberFormat("de-DE", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(euro);
}

function PunktwerteDialog({
  isOpen,
  onClose,
  onSaved,
  initialData,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialData?: PunktwerteFormData;
}) {
  const [form, setForm] = useState<PunktwerteFormData>({
    bundesland: initialData?.bundesland ?? "NRW",
    sgbTyp: initialData?.sgbTyp ?? "XI",
    punktwertEur: initialData?.punktwertEur ?? "",
    gueltigAb: initialData?.gueltigAb ?? new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set(field: keyof PunktwerteFormData, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.punktwertEur || !form.gueltigAb) {
      setError("Punktwert und Gültig ab sind Pflichtfelder.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const punktwertCentX10000 = Math.round(
        Number.parseFloat(form.punktwertEur.replace(",", ".")) * 10000
      );
      const payload = {
        bundesland: form.bundesland,
        sgbTyp: form.sgbTyp,
        punktwertCentX10000,
        gueltigAb: form.gueltigAb,
      };
      await apiClient.post("/api/v1/settings/tenant/punktwerte", payload);
      onSaved();
    } catch {
      setError("Fehler beim Speichern.");
    } finally {
      setSaving(false);
    }
  }

  if (!isOpen) return null;

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Neuen Punktwert hinzufügen"
      footer={
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" form="punktwert-form" variant="primary" isLoading={saving}>
            Speichern
          </Button>
        </div>
      }
    >
      <form id="punktwert-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="sgb-typ"
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            SGB-Typ
          </label>
          <select
            id="sgb-typ"
            value={form.sgbTyp}
            onChange={(e) => set("sgbTyp", e.target.value as "XI" | "V")}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
          >
            <option value="XI">SGB XI – Pflegeversicherung</option>
            <option value="V">SGB V – Krankenversicherung</option>
          </select>
        </div>
        <AivioDatePicker
          label="Gültig ab"
          value={form.gueltigAb ? new Date(form.gueltigAb) : null}
          onChange={(date) => set("gueltigAb", date ? date.toISOString().split("T")[0] || "" : "")}
        />
        <Input
          label="Punktwert in EUR"
          type="number"
          value={form.punktwertEur}
          onChange={(e) => set("punktwertEur", e.target.value)}
          placeholder="0,0352"
          step="0,0001"
        />
        <p className="text-xs text-gray-500">Beispiel: 0,0352 EUR entspricht 352 Cent x10000</p>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </form>
    </Modal>
  );
}

function PunktwerteSection({
  onSaved,
  refreshTrigger,
}: {
  onSaved: (msg: string) => void;
  refreshTrigger?: number;
}) {
  const [entries, setEntries] = useState<PunktwerteEintrag[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadEntries = useCallback(() => {
    setLoading(true);
    apiClient
      .get<PunktwerteEintrag[]>("/api/v1/settings/tenant/punktwerte")
      .then((data) => {
        setEntries(
          data.sort((a, b) => new Date(b.gueltigAb).getTime() - new Date(a.gueltigAb).getTime())
        );
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshTrigger is used to force reload when dialog saves
  useEffect(() => {
    loadEntries();
  }, [loadEntries, refreshTrigger]);

  async function handleDelete(id: string) {
    if (!confirm("Diesen Punktwert-Eintrag wirklich löschen?")) return;
    setDeletingId(id);
    try {
      await apiClient.delete(`/api/v1/settings/tenant/punktwerte/${id}`);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      onSaved("Punktwert gelöscht");
    } catch {
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>
      ) : entries.length === 0 ? (
        <div className="py-12 text-center text-gray-400 text-sm">
          Noch keine Punktwerte hinterlegt.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">
                  SGB-Typ
                </th>
                <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">
                  Gültig ab
                </th>
                <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">
                  Gültig bis
                </th>
                <th className="text-left px-3 py-2 font-medium text-gray-600 dark:text-gray-400">
                  Punktwert (EUR)
                </th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900">
              {entries.map((entry) => (
                <tr
                  key={entry.id}
                  className={`hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                    entry.gueltigBis === null ? "bg-[var(--brand-mist)] dark:bg-gray-950/20" : ""
                  }`}
                >
                  <td className="px-3 py-2">
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        entry.sgbTyp === "XI"
                          ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
                          : "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300"
                      }`}
                    >
                      SGB {entry.sgbTyp}
                    </span>
                    {entry.gueltigBis === null && (
                      <span className="ml-2 text-xs bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300 px-1.5 py-0.5 rounded font-medium">
                        Aktuell
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-gray-900 dark:text-gray-50 whitespace-nowrap">
                    {entry.gueltigAb}
                  </td>
                  <td className="px-3 py-2 text-gray-600 dark:text-gray-400 whitespace-nowrap">
                    {entry.gueltigBis ?? "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-gray-900 dark:text-gray-50">
                    {formatPunktwert(entry.punktwertCentX10000)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      disabled={deletingId === entry.id}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline disabled:opacity-50"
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

// ─── Tab 3: Fuhrparkverwaltung ────────────────────────────────────────────────

const VEHICLE_TYPE_LABELS: Record<Vehicle["type"], string> = {
  pkw: "PKW",
  e_pkw: "E-PKW",
  transporter: "Transporter",
  kleinbus: "Kleinbus",
  roller: "Roller",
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
    inactive: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    in_maintenance: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  };
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colors[status]}`}>
      {VEHICLE_STATUS_LABELS[status]}
    </span>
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

interface LogbookEntryForm {
  userId: string;
  reason: "tour" | "maintenance" | "private_use" | "other";
  startedAt: string;
  startMileage: string;
  notes: string;
}

interface DriverAssignmentForm {
  userId: string;
  validFrom: string;
  validTo: string;
  notes: string;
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
            {isEdit ? "Speichern" : "+ Fahrzeug"}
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
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Fahrzeugtyp
          </label>
          <select
            id="vehicle-type"
            value={form.type}
            onChange={(e) => set("type", e.target.value)}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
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
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
            >
              Status
            </label>
            <select
              id="vehicle-status"
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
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
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
          >
            Notizen
          </label>
          <textarea
            id="vehicle-notes"
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] resize-none"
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
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [logbook, setLogbook] = useState<VehicleLogbookEntry[]>([]);
  const [drivers, setDrivers] = useState<VehicleDriverAssignment[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [showLogbookModal, setShowLogbookModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [logbookForm, setLogbookForm] = useState<LogbookEntryForm>({
    userId: "",
    reason: "tour",
    startedAt: new Date().toISOString().slice(0, 16),
    startMileage: "",
    notes: "",
  });
  const [driverForm, setDriverForm] = useState<DriverAssignmentForm>({
    userId: "",
    validFrom: new Date().toISOString().split("T")[0]!,
    validTo: "",
    notes: "",
  });

  const load = useCallback(() => {
    apiClient
      .get<Vehicle[]>("/api/v1/vehicles")
      .then(setVehicles)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const result = await apiClient.get<{
        data: { id: string; firstName: string; lastName: string }[];
      }>("/api/v1/users");
      setUsers(
        Array.isArray(result.data)
          ? result.data.map((u) => ({
              id: u.id,
              name: `${u.firstName} ${u.lastName}`,
            }))
          : []
      );
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  }, []);

  useEffect(() => {
    load();
    loadUsers();
  }, [load, loadUsers]);

  const handleSelectVehicle = useCallback(async (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    try {
      const [logbookData, driverData] = await Promise.all([
        tourAPI.getVehicleLogbook(vehicle.id),
        tourAPI.getVehicleDrivers(vehicle.id),
      ]);
      setLogbook(logbookData);
      setDrivers(driverData);
    } catch (err) {
      console.error("Failed to load vehicle details:", err);
    }
  }, []);

  const handleCreateLogbookEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    try {
      await tourAPI.createLogbookEntry(selectedVehicle.id, {
        userId: logbookForm.userId,
        reason: logbookForm.reason,
        status: "active",
        startedAt: new Date(logbookForm.startedAt).toISOString(),
        endedAt: null,
        startMileage: logbookForm.startMileage ? Number.parseFloat(logbookForm.startMileage) : null,
        endMileage: null,
        notes: logbookForm.notes || null,
      });
      setShowLogbookModal(false);
      setLogbookForm({
        userId: "",
        reason: "tour",
        startedAt: new Date().toISOString().slice(0, 16),
        startMileage: "",
        notes: "",
      });
      handleSelectVehicle(selectedVehicle);
      onSaved("Fahrtenbucheintrag erstellt");
    } catch (err) {
      console.error("Failed to create logbook entry:", err);
    }
  };

  const handleDeleteLogbookEntry = async (entryId: string) => {
    if (!selectedVehicle) return;
    if (!confirm("Eintrag wirklich löschen?")) return;

    try {
      await tourAPI.deleteLogbookEntry(selectedVehicle.id, entryId);
      handleSelectVehicle(selectedVehicle);
      onSaved("Fahrtenbucheintrag gelöscht");
    } catch (err) {
      console.error("Failed to delete logbook entry:", err);
    }
  };

  const handleCreateDriverAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    try {
      await tourAPI.createDriverAssignment(selectedVehicle.id, {
        userId: driverForm.userId,
        validFrom: new Date(driverForm.validFrom).toISOString(),
        validTo: driverForm.validTo ? new Date(driverForm.validTo).toISOString() : null,
        notes: driverForm.notes || null,
        status: "active",
      });
      setShowDriverModal(false);
      setDriverForm({
        userId: "",
        validFrom: new Date().toISOString().split("T")[0]!,
        validTo: "",
        notes: "",
      });
      handleSelectVehicle(selectedVehicle);
      onSaved("Fahrer zugewiesen");
    } catch (err) {
      console.error("Failed to create driver assignment:", err);
    }
  };

  const handleDeleteDriverAssignment = async (assignmentId: string) => {
    if (!selectedVehicle) return;
    if (!confirm("Fahrer-Zuordnung wirklich löschen?")) return;

    try {
      await tourAPI.deleteDriverAssignment(selectedVehicle.id, assignmentId);
      handleSelectVehicle(selectedVehicle);
      onSaved("Fahrer-Zuordnung gelöscht");
    } catch (err) {
      console.error("Failed to delete driver assignment:", err);
    }
  };

  function handleSaved(v: Vehicle) {
    setVehicles((prev) => {
      const idx = prev.findIndex((x) => x.id === v.id);
      return idx >= 0 ? prev.map((x, i) => (i === idx ? v : x)) : [v, ...prev];
    });
    setModalVehicle(null);
    onSaved(modalVehicle === "new" ? "Fahrzeug angelegt" : "Fahrzeug aktualisiert");
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" variant="primary" size="sm" onClick={() => setModalVehicle("new")}>
          + Fahrzeug anlegen
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>
      ) : vehicles.length === 0 ? (
        <div className="py-12 text-center text-gray-400 text-sm">
          Noch keine Fahrzeuge hinterlegt.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[5fr_7fr] gap-6">
          {/* Vehicle List */}
          <div className="space-y-2">
            {vehicles.map((vehicle) => (
              <button
                key={vehicle.id}
                type="button"
                className={`w-full text-left p-3 border rounded-lg cursor-pointer transition ${
                  selectedVehicle?.id === vehicle.id
                    ? "border-[var(--brand-ink)] bg-[var(--brand-mist)]"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                onClick={() => handleSelectVehicle(vehicle)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-medium">{vehicle.name}</h3>
                    <p className="text-sm text-gray-600">
                      {vehicle.licensePlate} • {VEHICLE_TYPE_LABELS[vehicle.type]}
                    </p>
                    {vehicle.capacityPersons && (
                      <p className="text-xs text-gray-500">
                        Kapazität: {vehicle.capacityPersons} Personen
                      </p>
                    )}
                  </div>
                  <VehicleStatusBadge status={vehicle.status} />
                </div>
              </button>
            ))}
          </div>

          {/* Vehicle Details */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            {selectedVehicle ? (
              <div>
                <div
                  className="flex justify-between items-center mb-5 pb-4 border-b"
                  style={{ borderColor: "var(--section-header-border)" }}
                >
                  <div>
                    <h2 className="text-lg font-semibold" style={{ color: "var(--brand-ink)" }}>
                      {selectedVehicle.name}
                    </h2>
                    <p className="text-sm" style={{ color: "var(--section-header-text)" }}>
                      {selectedVehicle.licensePlate} • {VEHICLE_TYPE_LABELS[selectedVehicle.type]}
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setModalVehicle(selectedVehicle)}
                    size="sm"
                    variant="primary"
                  >
                    Bearbeiten
                  </Button>
                </div>

                {/* Current Driver */}
                <div className="mb-6">
                  <h3 className="font-medium mb-2">Aktueller Fahrer</h3>
                  {drivers.length > 0 ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--brand-ink)]">
                        {users.find((u) => u.id === drivers[0]?.userId)?.name || drivers[0]?.userId}
                      </span>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">Kein Fahrer zugewiesen</p>
                  )}
                </div>

                <hr className="border-gray-100 my-4" />

                {/* Logbook */}
                <div className="mb-6">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="font-medium text-gray-800">Fahrtenbuch</h3>
                    <Button
                      type="button"
                      onClick={() => setShowLogbookModal(true)}
                      size="sm"
                      variant="primary"
                      className="whitespace-nowrap flex-shrink-0"
                    >
                      Eintrag hinzufügen
                    </Button>
                  </div>
                  {logbook.length > 0 ? (
                    <div className="space-y-2">
                      {logbook.map((entry) => (
                        <div
                          key={entry.id}
                          className="p-2 border rounded text-sm flex justify-between items-center"
                        >
                          <div>
                            <p className="font-medium">
                              {new Date(entry.startedAt).toLocaleDateString()}
                            </p>
                            <p className="text-gray-600 text-xs">
                              Grund: {entry.reason} • Nutzer: {entry.userId}
                            </p>
                            {entry.notes && <p className="text-gray-500 text-xs">{entry.notes}</p>}
                          </div>
                          <Button
                            type="button"
                            onClick={() => handleDeleteLogbookEntry(entry.id)}
                            size="sm"
                            variant="danger"
                          >
                            Löschen
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">Keine Einträge</p>
                  )}
                </div>

                <hr className="border-gray-100 my-4" />

                {/* Driver Assignments */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="font-medium text-gray-800">Fahrer-Zuweisungen</h3>
                    <Button
                      type="button"
                      onClick={() => setShowDriverModal(true)}
                      size="sm"
                      variant="primary"
                      className="whitespace-nowrap flex-shrink-0"
                    >
                      Fahrer zuweisen
                    </Button>
                  </div>
                  {drivers.map((driver) => (
                    <div
                      key={driver.id}
                      className="p-2 border rounded text-sm flex justify-between items-center mb-2"
                    >
                      <div>
                        <p className="font-medium">
                          {users.find((u) => u.id === driver.userId)?.name || driver.userId}
                        </p>
                        <p className="text-gray-600 text-xs">
                          Gültig: {new Date(driver.validFrom).toLocaleDateString()} bis{" "}
                          {driver.validTo
                            ? new Date(driver.validTo).toLocaleDateString()
                            : "unbegrenzt"}
                        </p>
                      </div>
                      <Button
                        type="button"
                        onClick={() => handleDeleteDriverAssignment(driver.id)}
                        size="sm"
                        variant="danger"
                      >
                        Löschen
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">Fahrzeug auswählen für Details</div>
            )}
          </div>
        </div>
      )}

      {modalVehicle !== null && (
        <VehicleModal
          vehicle={modalVehicle === "new" ? null : modalVehicle}
          onClose={() => setModalVehicle(null)}
          onSaved={handleSaved}
        />
      )}

      {/* Logbook Entry Modal */}
      {showLogbookModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Fahrtenbuch-Eintrag</h2>
            <form onSubmit={handleCreateLogbookEntry} className="space-y-4">
              <div>
                <label htmlFor="logbook-user" className="block text-sm font-medium mb-1">
                  Nutzer
                </label>
                <select
                  id="logbook-user"
                  value={logbookForm.userId}
                  onChange={(e) => setLogbookForm({ ...logbookForm, userId: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                >
                  <option value="">Auswählen</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="logbook-reason" className="block text-sm font-medium mb-1">
                  Grund
                </label>
                <select
                  id="logbook-reason"
                  value={logbookForm.reason}
                  onChange={(e) =>
                    setLogbookForm({
                      ...logbookForm,
                      reason: e.target.value as LogbookEntryForm["reason"],
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="tour">Tour</option>
                  <option value="maintenance">Wartung</option>
                  <option value="private_use">Privatnutzung</option>
                  <option value="other">Sonstige</option>
                </select>
              </div>
              <div>
                <label htmlFor="logbook-startedAt" className="block text-sm font-medium mb-1">
                  Startzeit
                </label>
                <input
                  id="logbook-startedAt"
                  type="datetime-local"
                  value={logbookForm.startedAt}
                  onChange={(e) =>
                    setLogbookForm({
                      ...logbookForm,
                      startedAt: e.target.value,
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div>
                <label htmlFor="logbook-mileage" className="block text-sm font-medium mb-1">
                  Kilometerstand
                </label>
                <input
                  id="logbook-mileage"
                  type="number"
                  value={logbookForm.startMileage}
                  onChange={(e) =>
                    setLogbookForm({
                      ...logbookForm,
                      startMileage: e.target.value,
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="logbook-notes" className="block text-sm font-medium mb-1">
                  Notiz
                </label>
                <input
                  id="logbook-notes"
                  type="text"
                  value={logbookForm.notes}
                  onChange={(e) => setLogbookForm({ ...logbookForm, notes: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2 justify-end mt-4">
                <Button
                  type="button"
                  onClick={() => setShowLogbookModal(false)}
                  variant="secondary"
                  size="sm"
                >
                  Abbrechen
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Speichern
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Driver Assignment Modal */}
      {showDriverModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Fahrer zuweisen</h2>
            <form onSubmit={handleCreateDriverAssignment} className="space-y-4">
              <div>
                <label htmlFor="driver-user" className="block text-sm font-medium mb-1">
                  Nutzer
                </label>
                <select
                  id="driver-user"
                  value={driverForm.userId}
                  onChange={(e) => setDriverForm({ ...driverForm, userId: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                >
                  <option value="">Auswählen</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <AivioDatePicker
                  label="Gültig ab"
                  value={driverForm.validFrom ? new Date(driverForm.validFrom) : null}
                  onChange={(date) =>
                    setDriverForm({
                      ...driverForm,
                      validFrom: date ? date.toISOString().split("T")[0] || "" : "",
                    })
                  }
                />
              </div>
              <div>
                <AivioDatePicker
                  label="Gültig bis (optional)"
                  value={driverForm.validTo ? new Date(driverForm.validTo) : null}
                  onChange={(date) =>
                    setDriverForm({
                      ...driverForm,
                      validTo: date ? date.toISOString().split("T")[0] || "" : "",
                    })
                  }
                />
              </div>
              <div>
                <label htmlFor="driver-notes" className="block text-sm font-medium mb-1">
                  Notiz
                </label>
                <input
                  id="driver-notes"
                  type="text"
                  value={driverForm.notes}
                  onChange={(e) => setDriverForm({ ...driverForm, notes: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2 justify-end mt-4">
                <Button
                  type="button"
                  onClick={() => setShowDriverModal(false)}
                  variant="secondary"
                  size="sm"
                >
                  Abbrechen
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Speichern
                </Button>
              </div>
            </form>
          </div>
        </div>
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
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-50">Mein Pflegedienst</h1>
        <p className="text-sm text-gray-500 mt-1">
          Stammdaten, Leistungskatalog und Fuhrpark verwalten
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        <TabBar active={activeTab} onChange={setActiveTab} />

        <div className="p-4 md:p-6">
          {activeTab === "organisation" &&
            (loadingTenant ? (
              <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>
            ) : (
              <OrgTab
                tenant={tenant}
                onSaved={setToast}
                onTenantUpdate={(updatedTenant) => {
                  setTenant(updatedTenant);
                }}
              />
            ))}
          {activeTab === "leistungen" && <LeistungenTab onSaved={setToast} />}
          {activeTab === "fuhrpark" && <FuhrparkTab onSaved={setToast} />}
        </div>
      </div>

      {toast && <Toast message={toast} onDone={clearToast} />}
    </div>
  );
}
