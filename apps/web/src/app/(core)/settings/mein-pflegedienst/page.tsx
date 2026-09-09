"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Modal } from "@/components/molecules/Modal";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { StaffList } from "@/components/screens/StaffList";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { apiClient } from "@/lib/api/client";
import { getCatalogQualifications } from "@/lib/api/staff";
import { type VehicleDriverAssignment, type VehicleLogbookEntry, tourAPI } from "@/lib/api/tours";
import { useTenant } from "@/contexts/TenantContext";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

// ─── Types ───────────────────────────────────────────────────────────────────

interface LeistungsgrundlagenConfig {
  sgb_xi: boolean;
  sgb_v: boolean;
  privat: boolean;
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
  ikNumber?: string | null;
  kimAddress?: string | null;
  tiGatewayProvider?: "rise" | "famedly" | "akquinet" | "eigener" | null;
  smcbCardId?: string | null;
  approvedKassen?: string | null;
  billingAgencyName?: string | null;
  billingAgencyIk?: string | null;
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

interface ImpactPreviewEntry {
  id: string;
  name: string;
  kuerzel: string;
  punkte: number;
  aktuellerPreis: number;
  neuerPreis: number;
  deltaAbs: number;
  deltaProzent: number;
}

interface ImpactPreviewData {
  data: ImpactPreviewEntry[];
  meta: {
    sgbTyp: string;
    punktwert: number;
    gueltigAb: string;
    count: number;
  };
}

interface Vollkostensatz {
  id: string;
  qualificationId: string;
  qualificationName: string;
  rateEurPerHour: number;
  gueltigAb: string;
  isDefault: boolean;
}

interface VollkostensatzFormData {
  qualificationId: string;
  rateEurPerHour: string;
  gueltigAb: string;
}

interface BlockConfig {
  id: string;
  name: string;
  zeitfensterVon: string;
  zeitfensterBis: string;
  sortOrder: number;
  isAktiviert: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

interface BlockConfigFormData {
  name: string;
  zeitfensterVon: string;
  zeitfensterBis: string;
  isAktiviert: boolean;
}

type Tab =
  | "organisation"
  | "leistungen"
  | "fuhrpark"
  | "mitarbeiter"
  | "ti-abrechnung"
  | "vollkostensaetze"
  | "tageszeit-blöcke";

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
  { key: "mitarbeiter", label: "Mitarbeiter:innen" },
  { key: "ti-abrechnung", label: "TI & Abrechnung" },
  { key: "vollkostensaetze", label: "Qualifikationskatalog" },
  { key: "tageszeit-blöcke", label: "Tageszeit-Blöcke" },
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
// Neuimplementierung nach Handoff Abschnitt 6 (GRAAAAAA-14419)

function OrgTab({
  tenant,
  onSaved,
  onTenantUpdate,
  onDirtyChange,
}: {
  tenant: TenantData | null;
  onSaved: (msg: string) => void;
  onTenantUpdate: (updatedTenant: TenantData) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const cfg = tenant?.config;

  const parsePlzOrt = (val: string | null | undefined): { plz: string; ort: string } => {
    if (!val) return { plz: "", ort: "" };
    const idx = val.indexOf(" ");
    return idx >= 0 ? { plz: val.slice(0, idx), ort: val.slice(idx + 1) } : { plz: val, ort: "" };
  };

  const joinPlzOrt = (plz: string, ort: string): string => {
    const p = plz.trim();
    const o = ort.trim();
    return p && o ? `${p} ${o}` : p || o;
  };

  const initialPlzOrt = parsePlzOrt(cfg?.plzOrt);

  const [form, setForm] = useState({
    name: tenant?.name ?? "",
    ikNummer: tenant?.ikNummer ?? "",
    logoUrl: cfg?.logoUrl ?? "",
    strasseHausnummer: cfg?.strasseHausnummer ?? "",
    plz: initialPlzOrt.plz,
    ort: initialPlzOrt.ort,
    telefon: cfg?.telefon ?? "",
    email: cfg?.email ?? "",
    dsbName: cfg?.datenschutzbeauftragterName ?? "",
    dsbEmail: cfg?.datenschutzbeauftragterEmail ?? "",
  });
  const [initialSnapshot, setInitialSnapshot] = useState<typeof form | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoUploadError, setLogoUploadError] = useState<string | null>(null);
  const [logoRemoved, setLogoRemoved] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  const resetForm = useCallback(() => {
    if (!initialSnapshot) return;
    setForm({ ...initialSnapshot });
    setLogoImgFailed(false);
    setLogoUploadError(null);
    setLogoRemoved(false);
  }, [initialSnapshot]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: parsePlzOrt is defined inline
  useEffect(() => {
    if (tenant && initialSnapshot === null) {
      const p = parsePlzOrt(cfg?.plzOrt);
      const snap = {
        name: tenant?.name ?? "",
        ikNummer: tenant?.ikNummer ?? "",
        logoUrl: cfg?.logoUrl ?? "",
        strasseHausnummer: cfg?.strasseHausnummer ?? "",
        plz: p.plz,
        ort: p.ort,
        telefon: cfg?.telefon ?? "",
        email: cfg?.email ?? "",
        dsbName: cfg?.datenschutzbeauftragterName ?? "",
        dsbEmail: cfg?.datenschutzbeauftragterEmail ?? "",
      };
      setInitialSnapshot(snap);
      setForm(snap);
    }
  }, [tenant, cfg, initialSnapshot]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: parsePlzOrt is defined inline
  useEffect(() => {
    if (tenant) {
      const p = parsePlzOrt(cfg?.plzOrt);
      setForm((f) => ({
        ...f,
        name: tenant.name ?? "",
        ikNummer: tenant.ikNummer ?? "",
        logoUrl: cfg?.logoUrl ?? "",
        strasseHausnummer: cfg?.strasseHausnummer ?? "",
        plz: p.plz,
        ort: p.ort,
        telefon: cfg?.telefon ?? "",
        email: cfg?.email ?? "",
        dsbName: cfg?.datenschutzbeauftragterName ?? "",
        dsbEmail: cfg?.datenschutzbeauftragterEmail ?? "",
      }));
      setLogoImgFailed(false);
    }
  }, [tenant, cfg]);

  const isDirty =
    initialSnapshot !== null &&
    (form.name !== initialSnapshot.name ||
      form.ikNummer !== initialSnapshot.ikNummer ||
      form.logoUrl !== initialSnapshot.logoUrl ||
      form.strasseHausnummer !== initialSnapshot.strasseHausnummer ||
      form.plz !== initialSnapshot.plz ||
      form.ort !== initialSnapshot.ort ||
      form.telefon !== initialSnapshot.telefon ||
      form.email !== initialSnapshot.email ||
      form.dsbName !== initialSnapshot.dsbName ||
      form.dsbEmail !== initialSnapshot.dsbEmail);

  useEffect(() => {
    if (onDirtyChange) onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const dirtyFieldCount = useMemo(() => {
    if (!initialSnapshot) return 0;
    let n = 0;
    const s = initialSnapshot;
    if (form.name !== s.name) n++;
    if (form.ikNummer !== s.ikNummer) n++;
    if (form.logoUrl !== s.logoUrl) n++;
    if (form.strasseHausnummer !== s.strasseHausnummer) n++;
    if (form.plz !== s.plz) n++;
    if (form.ort !== s.ort) n++;
    if (form.telefon !== s.telefon) n++;
    if (form.email !== s.email) n++;
    if (form.dsbName !== s.dsbName) n++;
    if (form.dsbEmail !== s.dsbEmail) n++;
    return n;
  }, [form, initialSnapshot]);

  function setField(field: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  function validateIkNummer(v: string): string | null {
    if (!v) return null;
    return /^\d{9}$/.test(v) ? null : "IK-Nummer muss aus 9 Ziffern bestehen.";
  }

  function validateEmail(v: string): string | null {
    if (!v) return null;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return re.test(v) ? null : "Bitte eine gültige E-Mail-Adresse eingeben.";
  }

  function validatePlz(v: string): string | null {
    if (!v) return null;
    return /^\d{5}$/.test(v) ? null : "PLZ muss aus 5 Ziffern bestehen.";
  }

  function validateField(field: string, value: string): string | null {
    if (!value) return "Dieses Feld ist erforderlich";
    if (field === "name" && value.length > 120)
      return "Bitte den Namen des Pflegedienstes eingeben.";
    if (field === "ikNummer") return validateIkNummer(value);
    if (field === "plz") return validatePlz(value);
    if (field === "ort" && !value.trim()) return "Bitte den Ort eingeben.";
    if (field === "strasseHausnummer" && !value.trim())
      return "Bitte Straße und Hausnummer eingeben.";
    if (field === "email" && value) return validateEmail(value);
    return null;
  }

  async function handleLogoUpload(file: File) {
    if (!["image/png", "image/jpeg", "image/svg+xml"].includes(file.type)) {
      setLogoUploadError("Nur PNG, JPG oder SVG möglich.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setLogoUploadError("Datei ist größer als 5 MB.");
      return;
    }
    setLogoUploading(true);
    setLogoUploadError(null);
    setLogoImgFailed(false);
    setLogoRemoved(false);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const token = localStorage.getItem("auth-token");
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const res = await fetch(`${baseUrl}/api/v1/settings/tenant/logo`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: fd,
      });
      if (!res.ok) throw new Error("Upload fehlgeschlagen");
      const { logoUrl } = await res.json();
      setForm((f) => ({ ...f, logoUrl }));
    } catch {
      setLogoUploadError("Upload fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setLogoUploading(false);
    }
  }

  async function handleRemoveLogo() {
    setForm((f) => ({ ...f, logoUrl: "" }));
    setLogoImgFailed(false);
    setLogoRemoved(true);
    setTimeout(() => setLogoRemoved(false), 8000);
  }

  function handleRetryLogo() {
    if (form.logoUrl) {
      const bustUrl = form.logoUrl.includes("?")
        ? `${form.logoUrl}&_=${Date.now()}`
        : `${form.logoUrl}?_=${Date.now()}`;
      setForm((f) => ({ ...f, logoUrl: bustUrl }));
      setLogoImgFailed(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    const errors: Record<string, string | undefined> = {};
    const requiredFields: (keyof typeof form)[] = [
      "name",
      "ikNummer",
      "strasseHausnummer",
      "plz",
      "ort",
    ];
    for (const f of requiredFields) {
      const val = form[f];
      if (f === "plz") {
        if (!val) errors.plz = "Dieses Feld ist erforderlich";
        else {
          const plzErr = validatePlz(val);
          if (plzErr) errors.plz = plzErr;
        }
      } else {
        const err = validateField(f, val as string);
        if (err) errors[f] = err;
      }
    }
    const ikErr = validateIkNummer(form.ikNummer);
    if (ikErr) errors.ikNummer = ikErr;
    if (form.email) {
      const emailErr = validateEmail(form.email);
      if (emailErr) errors.email = emailErr;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstKey = Object.keys(errors)[0] as keyof typeof form;
      const firstEl = formRef.current?.querySelector(`[name="${firstKey}"]`) as HTMLElement;
      firstEl?.focus();
      return;
    }

    setSaving(true);
    setSaveError(null);
    setFieldErrors({});
    try {
      const plzOrtValue = joinPlzOrt(form.plz, form.ort);
      const response = await apiClient.put<TenantData>("/api/v1/settings/tenant/config", {
        name: form.name || null,
        ikNummer: form.ikNummer || null,
        logoUrl: form.logoUrl || null,
        strasseHausnummer: form.strasseHausnummer || null,
        plzOrt: plzOrtValue || null,
        telefon: form.telefon || null,
        email: form.email || null,
        datenschutzbeauftragterName: form.dsbName || null,
        datenschutzbeauftragterEmail: form.dsbEmail || null,
      });
      onTenantUpdate(response);
      const snap = { ...form };
      setInitialSnapshot(snap);
      onSaved("Organisationsdaten gespeichert.");
    } catch {
      setSaveError(
        "Speichern fehlgeschlagen — Verbindung unterbrochen. Deine Änderungen sind noch da."
      );
    } finally {
      setSaving(false);
    }
  }

  const showLogoErrorAlert = form.logoUrl && logoImgFailed;

  return (
    <div className="space-y-6" ref={formRef}>
      {/* ── Single Card ── */}
      <div className="bg-white border border-gray-200 rounded-xl px-6">
        {/* Sektion A: Pflegedienst */}
        <div className="grid grid-cols-1 @[1052px]:grid-cols-[240px_1fr] gap-8 py-6 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-[var(--brand-ink)]">Pflegedienst</h2>
            <p className="text-[13px] leading-normal text-gray-500 mt-1">
              Rechtlicher Name und Institutionskennzeichen. Das Bundesland ist an die Abrechnung
              gebunden.
            </p>
          </div>
          <div className="flex flex-col gap-4 max-w-[560px]">
            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="org-name"
                className="text-[13px] font-medium leading-[1.3] text-gray-700"
              >
                Name{" "}
                <span className="text-[var(--color-danger)] ml-[3px]" aria-hidden="true">
                  *
                </span>
              </label>
              <div
                className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                ${fieldErrors.name ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
              >
                <input
                  id="org-name"
                  name="name"
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="Pflegedienst Sonnenschein GmbH"
                  maxLength={120}
                  aria-required="true"
                  aria-invalid={!!fieldErrors.name}
                  className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                />
              </div>
              {fieldErrors.name && (
                <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>
            {/* IK-Nummer + Bundesland Grid */}
            <div className="grid grid-cols-2 gap-4">
              {/* IK-Nummer */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-ik"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  IK-Nummer{" "}
                  <span className="text-[var(--color-danger)] ml-[3px]" aria-hidden="true">
                    *
                  </span>
                </label>
                <div
                  className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                  ${fieldErrors.ikNummer ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                  focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
                >
                  <input
                    id="org-ik"
                    name="ikNummer"
                    value={form.ikNummer}
                    onChange={(e) => setField("ikNummer", e.target.value)}
                    placeholder="260123456"
                    maxLength={9}
                    inputMode="numeric"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.ikNummer}
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
                {fieldErrors.ikNummer && (
                  <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                    {fieldErrors.ikNummer}
                  </p>
                )}
                {!fieldErrors.ikNummer && (
                  <p className="text-xs leading-[1.4] text-gray-500">
                    9-stelliges Institutionskennzeichen
                  </p>
                )}
              </div>
              {/* Bundesland (read-only) */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium leading-[1.3] text-gray-700">
                  Bundesland
                </span>
                <output className="h-9 px-3 flex items-center gap-2 bg-[#F9FAFB] border border-gray-200 text-sm rounded-md text-[var(--brand-ink)]">
                  <svg
                    className="w-[14px] h-[14px] text-gray-400 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  <span className="flex-1">
                    {tenant?.bundesland === "NRW"
                      ? "Nordrhein-Westfalen"
                      : (tenant?.bundesland ?? "–")}
                  </span>
                </output>
                <p className="text-xs leading-[1.4] text-gray-500">Änderung über Support</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sektion B: Kontaktdaten */}
        <div className="grid grid-cols-1 @[1052px]:grid-cols-[240px_1fr] gap-8 py-6 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-[var(--brand-ink)]">Kontaktdaten</h2>
            <p className="text-[13px] leading-normal text-gray-500 mt-1">
              Erscheint auf Rechnungen, Verordnungen und im Klient:innen-Portal.
            </p>
          </div>
          <div className="flex flex-col gap-4 max-w-[560px]">
            {/* Straße & Hausnummer */}
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="org-strasse"
                className="text-[13px] font-medium leading-[1.3] text-gray-700"
              >
                Straße & Hausnummer{" "}
                <span className="text-[var(--color-danger)] ml-[3px]" aria-hidden="true">
                  *
                </span>
              </label>
              <div
                className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                ${fieldErrors.strasseHausnummer ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
              >
                <input
                  id="org-strasse"
                  name="strasseHausnummer"
                  value={form.strasseHausnummer}
                  onChange={(e) => setField("strasseHausnummer", e.target.value)}
                  placeholder="Wilhelmstraße 16"
                  aria-required="true"
                  aria-invalid={!!fieldErrors.strasseHausnummer}
                  className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                />
              </div>
              {fieldErrors.strasseHausnummer && (
                <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                  {fieldErrors.strasseHausnummer}
                </p>
              )}
            </div>
            {/* PLZ + Ort Grid */}
            <div className="grid grid-cols-[140px_1fr] gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-plz"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  PLZ{" "}
                  <span className="text-[var(--color-danger)] ml-[3px]" aria-hidden="true">
                    *
                  </span>
                </label>
                <div
                  className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                  ${fieldErrors.plz ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                  focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
                >
                  <input
                    id="org-plz"
                    name="plz"
                    value={form.plz}
                    onChange={(e) => setField("plz", e.target.value)}
                    placeholder="50996"
                    maxLength={5}
                    inputMode="numeric"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.plz}
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
                {fieldErrors.plz && (
                  <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                    {fieldErrors.plz}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-ort"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  Ort{" "}
                  <span className="text-[var(--color-danger)] ml-[3px]" aria-hidden="true">
                    *
                  </span>
                </label>
                <div
                  className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                  ${fieldErrors.ort ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                  focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
                >
                  <input
                    id="org-ort"
                    name="ort"
                    value={form.ort}
                    onChange={(e) => setField("ort", e.target.value)}
                    placeholder="Köln"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.ort}
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
                {fieldErrors.ort && (
                  <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                    {fieldErrors.ort}
                  </p>
                )}
              </div>
            </div>
            {/* Telefon + E-Mail Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-telefon"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  Telefon
                </label>
                <div className="h-9 px-3 flex items-center gap-2 bg-white border border-gray-300 text-sm text-[var(--brand-ink)] rounded-md focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)] transition-[border-color,box-shadow] duration-[120ms]">
                  <svg
                    className="w-4 h-4 text-gray-500 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                  <input
                    id="org-telefon"
                    name="telefon"
                    type="tel"
                    value={form.telefon}
                    onChange={(e) => setField("telefon", e.target.value)}
                    placeholder="+49 221 1234567"
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-email"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  E-Mail
                </label>
                <div
                  className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                  ${fieldErrors.email ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                  focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
                >
                  <svg
                    className="w-4 h-4 text-gray-500 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  <input
                    id="org-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setField("email", e.target.value)}
                    placeholder="info@pflegedienst-sonnenschein.de"
                    aria-invalid={!!fieldErrors.email}
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sektion C: Logo */}
        <div className="grid grid-cols-1 @[1052px]:grid-cols-[240px_1fr] gap-8 py-6 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-[var(--brand-ink)]">Logo</h2>
            <p className="text-[13px] leading-normal text-gray-500 mt-1">
              PNG, JPG, SVG — max. 5 MB. Quadratisch oder Querformat.
            </p>
          </div>
          <div className="flex flex-col gap-4 max-w-[560px]">
            {/* Logo loading error inline alert */}
            {showLogoErrorAlert && (
              <div
                className="flex items-start gap-3 p-3.5 bg-[#FEF3C7] border border-[#FDE68A] rounded-lg w-full"
                role="alert"
              >
                <svg
                  className="w-[18px] h-[18px] text-[#D97706] shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#78350F]">
                    Logo konnte nicht geladen werden. Lade es erneut hoch oder entferne es.
                  </p>
                </div>
              </div>
            )}
            {/* Logo Preview Row */}
            <div className="flex items-center gap-4 max-w-[560px]">
              {/* Preview */}
              <div className="size-[72px] shrink-0 rounded-lg bg-[#F9FAFB] border border-gray-200 grid place-items-center overflow-hidden">
                {!form.logoUrl || logoRemoved ? (
                  <svg
                    className="w-6 h-6 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                    />
                  </svg>
                ) : logoImgFailed ? (
                  <svg
                    className="w-6 h-6 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                    />
                  </svg>
                ) : logoUploading ? (
                  <div className="size-full bg-[#F3F4F6] animate-pulse" />
                ) : (
                  <img
                    src={form.logoUrl}
                    alt={tenant?.name ?? "Pflegedienst Logo"}
                    className="size-full object-contain p-1.5"
                    onError={() => setLogoImgFailed(true)}
                    onLoad={() => setLogoImgFailed(false)}
                  />
                )}
              </div>
              {/* Actions */}
              <div className="flex flex-col gap-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-[13px] font-medium bg-white border-[1.5px] border-gray-300 text-[var(--brand-ink)] hover:bg-[#F5F7FA] cursor-pointer transition-colors">
                    <svg
                      className="w-[14px] h-[14px]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                      />
                    </svg>
                    Logo hochladen
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.svg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleLogoUpload(file);
                      }}
                      disabled={logoUploading}
                      className="sr-only"
                    />
                  </label>
                  {form.logoUrl && !logoRemoved && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-[13px] font-medium bg-transparent text-[var(--color-danger)] hover:bg-[#FEE2E2] transition-colors"
                    >
                      <svg
                        className="w-[14px] h-[14px]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                      Entfernen
                    </button>
                  )}
                  {showLogoErrorAlert && (
                    <button
                      type="button"
                      onClick={handleRetryLogo}
                      className="inline-flex items-center gap-1.5 h-7 px-3 rounded-md text-[13px] font-medium bg-white border-[1.5px] border-gray-300 text-[var(--brand-ink)] hover:bg-[#F5F7FA] transition-colors"
                    >
                      Erneut laden
                    </button>
                  )}
                </div>
                {/* Status text */}
                {logoUploading && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <svg
                      className="w-3 h-3 text-[var(--brand-ink)] animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      />
                    </svg>
                    Wird hochgeladen …
                  </p>
                )}
                {!logoUploading && logoUploadError && (
                  <p className="text-xs text-[var(--color-danger)]">{logoUploadError}</p>
                )}
                {!logoUploading && !logoUploadError && logoRemoved && (
                  <p className="text-xs text-gray-500">
                    Logo entfernt —{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setLogoRemoved(false);
                        resetForm();
                      }}
                      className="font-semibold text-[var(--brand-ink)] hover:underline"
                    >
                      Rückgängig
                    </button>
                  </p>
                )}
                {!logoUploading && !logoUploadError && !logoRemoved && !form.logoUrl && (
                  <p className="text-xs text-gray-500">Noch kein Logo hinterlegt</p>
                )}
                {!logoUploading &&
                  !logoUploadError &&
                  !logoRemoved &&
                  form.logoUrl &&
                  !showLogoErrorAlert && <p className="text-xs text-gray-500">Logo geladen</p>}
              </div>
            </div>
            {/* Upload error resets preview border */}
          </div>
        </div>

        {/* Sektion D: Datenschutz */}
        <div className="grid grid-cols-1 @[1052px]:grid-cols-[240px_1fr] gap-8 py-6">
          <div>
            <h2 className="text-base font-semibold text-[var(--brand-ink)]">Datenschutz</h2>
            <p className="text-[13px] leading-normal text-gray-500 mt-1">
              Datenschutzbeauftragte:r nach Art. 37 DSGVO.
            </p>
          </div>
          <div className="flex flex-col gap-4 max-w-[560px]">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-dsb-name"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  Datenschutzbeauftragte(r) – Name
                </label>
                <div className="h-9 px-3 flex items-center gap-2 bg-white border border-gray-300 text-sm text-[var(--brand-ink)] rounded-md focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)] transition-[border-color,box-shadow] duration-[120ms]">
                  <input
                    id="org-dsb-name"
                    name="dsbName"
                    value={form.dsbName}
                    onChange={(e) => setField("dsbName", e.target.value)}
                    placeholder="Maria Muste"
                    maxLength={120}
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="org-dsb-email"
                  className="text-[13px] font-medium leading-[1.3] text-gray-700"
                >
                  Datenschutzbeauftragte(r) – E-Mail
                </label>
                <div
                  className={`h-9 px-3 flex items-center gap-2 bg-white border text-sm text-[var(--brand-ink)] rounded-md transition-[border-color,box-shadow] duration-[120ms]
                  ${fieldErrors.dsbEmail ? "border-[var(--color-danger)] shadow-[inset_0_0_0_1px_var(--color-danger)]" : "border-gray-300"}
                  focus-within:border-[var(--brand-ink)] focus-within:shadow-[inset_0_0_0_1px_var(--brand-ink)]`}
                >
                  <input
                    id="org-dsb-email"
                    name="dsbEmail"
                    type="email"
                    value={form.dsbEmail}
                    onChange={(e) => setField("dsbEmail", e.target.value)}
                    placeholder="datenschutz@pflegedienst-sonnenschein.de"
                    aria-invalid={!!fieldErrors.dsbEmail}
                    className="w-full bg-transparent text-sm text-[var(--brand-ink)] placeholder:text-gray-400 focus:outline-none h-full"
                  />
                </div>
                {fieldErrors.dsbEmail && (
                  <p className="text-xs leading-[1.4] text-[var(--color-danger)]" role="alert">
                    {fieldErrors.dsbEmail}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Save error alert */}
      {saveError && (
        <div
          className="flex items-center gap-3 p-3.5 bg-[#FEE2E2] border border-[#FECACA] rounded-lg"
          role="alert"
        >
          <svg
            className="w-4 h-4 text-[var(--color-danger)] shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="text-[13px] text-[var(--color-danger)] flex-1">{saveError}</p>
          <button
            type="button"
            onClick={handleSave}
            className="h-7 px-3 rounded-md text-[13px] font-medium bg-white border-[1.5px] border-gray-300 text-[var(--brand-ink)] hover:bg-[#F5F7FA] transition-colors"
          >
            Erneut versuchen
          </button>
        </div>
      )}

      {/* ── Sticky Save Bar ── */}
      <div
        className={`sticky bottom-0 -mx-8 px-8 h-16 bg-white border-t border-gray-200 z-[200] flex items-center justify-between transition-transform duration-[200ms] ease-out ${
          isDirty ? "translate-y-0" : "translate-y-full"
        }`}
        aria-hidden={!isDirty}
      >
        <div className="flex items-center gap-2 text-[13px] text-gray-700">
          {saving ? (
            <>
              <svg
                className="w-[14px] h-[14px] text-[var(--brand-ink)] animate-spin"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              <span>Wird gespeichert …</span>
            </>
          ) : Object.keys(fieldErrors).length > 0 && isDirty ? (
            <>
              <svg
                className="w-[14px] h-[14px] text-[var(--color-danger)] shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-[var(--color-danger)]">
                {Object.keys(fieldErrors).length === 1
                  ? "1 Feld prüfen"
                  : `${Object.keys(fieldErrors).length} Felder prüfen`}
              </span>
            </>
          ) : (
            <>
              <span className="w-2 h-2 rounded-full bg-[var(--color-warning)]" aria-hidden="true" />
              <span>
                {dirtyFieldCount === 1
                  ? "Ungespeicherte Änderungen in 1 Feld"
                  : `Ungespeicherte Änderungen in ${dirtyFieldCount} Feldern`}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetForm}
            disabled={saving}
            className="h-9 px-4 rounded-md bg-white border-[1.5px] border-gray-300 text-[var(--brand-ink)] text-sm font-medium hover:bg-[#F5F7FA] disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Verwerfen
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !isDirty}
            aria-busy={saving}
            className="h-9 px-4 rounded-md bg-[var(--brand-ink)] text-white text-sm font-medium hover:bg-[var(--brand-slate)] disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Speichern
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Unsaved Changes Modal ───────────────────────────────────────────────────

function UnsavedChangesModal({
  isOpen,
  onConfirm,
  onCancel,
}: {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Nicht gespeicherte Änderungen"
      footer={
        <div className="flex gap-2 justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={onConfirm}
            aria-label="Verwerfen und weiter"
          >
            Verwerfen und weiter
          </Button>
          <Button type="button" variant="primary" onClick={onCancel} aria-label="Zurück" autoFocus>
            Zurück
          </Button>
        </div>
      }
    >
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Sie haben nicht gespeicherte Änderungen. Möchten Sie den Reiter wirklich verlassen?
      </p>
    </Modal>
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

function LeistungenTab({
  onSaved,
  selectedTenantId,
}: { onSaved: (msg: string) => void; selectedTenantId: string | null }) {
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
            });
          } else {
            setLeistungsgrundlagen(data.leistungsgrundlagen as LeistungsgrundlagenConfig);
          }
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
      const lgArray: Array<"sgb_xi" | "sgb_v" | "privat"> = [
        ...(leistungsgrundlagen.sgb_xi ? ["sgb_xi" as const] : []),
        ...(leistungsgrundlagen.sgb_v ? ["sgb_v" as const] : []),
        ...(leistungsgrundlagen.privat ? ["privat" as const] : []),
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

  async function handleActivateAllLeistungen(grundlagenTyp: "sgb_xi" | "sgb_v" | "privat") {
    const response = await apiClient.post<{ activatedCount: number; total: number }>(
      "/api/v1/settings/tenant/leistungskomplexe/activate-all",
      {
        grundlagenTyp,
      }
    );

    // Reload Leistungskomplexe to reflect activated state
    const updatedItems = await apiClient.get<Leistungskomplex[]>(
      "/api/v1/settings/tenant/leistungskomplexe"
    );
    setItems(updatedItems);
    setDirty(true);

    return response;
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
            ].map((lg) => (
              <div key={lg.key} className="flex items-center gap-3">
                <ToggleSwitch
                  checked={leistungsgrundlagen[lg.key]}
                  onCheckedChange={async () => {
                    const newValue = !leistungsgrundlagen[lg.key];

                    // Update state first
                    setLeistungsgrundlagen((prev) => ({
                      ...prev,
                      [lg.key]: newValue,
                    }));

                    // If toggling ON, activate all Leistungskomplexe of this type
                    if (newValue && lg.key !== "privat") {
                      try {
                        const result = await handleActivateAllLeistungen(lg.key);
                        if (result) {
                          onSaved(
                            `Alle ${result.activatedCount} ${result.activatedCount === 1 ? "Leistung" : "Leistungen"} aktiviert`
                          );
                        }
                      } catch (error) {
                        // Rollback on error
                        setLeistungsgrundlagen((prev) => ({
                          ...prev,
                          [lg.key]: false,
                        }));
                        onSaved("Fehler beim Aktivieren. Bitte erneut versuchen.");
                      }
                    }
                  }}
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">{lg.label}</span>
              </div>
            ))}
          </div>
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
                    ? "bg-[var(--pill-active-bg)] text-[var(--brand-ink)] dark:text-gray-100 border-[var(--pill-active-border)]"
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

function formatPriceEuro(cents: number): string {
  const euro = cents / 100;
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(euro);
}

function InlineImpactPreview({
  sgbTyp,
  punktwertEur,
  gueltigAb,
}: {
  sgbTyp: "XI" | "V";
  punktwertEur: string;
  gueltigAb: string;
}) {
  const [previewData, setPreviewData] = useState<ImpactPreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sortConfig, setSortConfig] = useState<{
    key: keyof ImpactPreviewEntry;
    direction: "asc" | "desc";
  } | null>(null);

  // Debounced fetch of impact preview
  useEffect(() => {
    if (!punktwertEur || !gueltigAb) {
      setPreviewData(null);
      return;
    }

    const punktwertCentX10000 = Math.round(
      Number.parseFloat(punktwertEur.replace(",", ".")) * 10000
    );

    if (Number.isNaN(punktwertCentX10000)) {
      setPreviewData(null);
      return;
    }

    const fetchPreview = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          punktwert: punktwertCentX10000.toString(),
          gueltigAb,
        });
        const result = await apiClient.get<ImpactPreviewData>(
          `/api/v1/leistungskatalog/${sgbTyp}/impact-preview?${params}`
        );
        setPreviewData(result);
      } catch (error) {
        console.error("Failed to fetch impact preview:", error);
        setPreviewData(null);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchPreview, 300);
    return () => clearTimeout(debounceTimer);
  }, [sgbTyp, punktwertEur, gueltigAb]);

  const handleSort = (key: keyof ImpactPreviewEntry) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const getSortedData = () => {
    if (!previewData?.data) return [];

    // Deduplicate by (kuerzel, aktuellerPreis) - keep first occurrence
    // Backend may return same Leistung with different UUIDs, so we dedup by content
    const uniqueMap = new Map<string, ImpactPreviewEntry>();
    for (const item of previewData.data) {
      const key = `${item.kuerzel}::${item.aktuellerPreis}`;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, item);
      }
    }
    const uniqueData = Array.from(uniqueMap.values());

    const sorted = [...uniqueData];
    if (sortConfig) {
      sorted.sort((a, b) => {
        const aVal = a[sortConfig.key];
        const bVal = b[sortConfig.key];
        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }
    return sorted;
  };

  const sortedData = getSortedData();
  const displayedData = expanded ? sortedData : sortedData.slice(0, 6);
  const showAll = sortedData.length > 6;

  // Calculate max delta for bar width calculation
  const maxDelta =
    sortedData.length > 0 ? Math.max(...sortedData.map((d) => Math.abs(d.deltaProzent))) : 0;

  // Calculate summary stats
  const totalIncrease = sortedData.filter((d) => d.deltaAbs > 0).length;
  const totalDecrease = sortedData.filter((d) => d.deltaAbs < 0).length;
  const totalUnchanged = sortedData.filter((d) => d.deltaAbs === 0).length;
  const avgDelta =
    sortedData.length > 0
      ? sortedData.reduce((sum, d) => sum + Math.abs(d.deltaProzent), 0) / sortedData.length
      : 0;

  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-500">
        {loading ? (
          <div className="py-4 text-center">Berechne Auswirkung...</div>
        ) : previewData?.data ? (
          <>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Zusammenfassung:</span>
              <span className="text-orange-600">{totalIncrease} Erhöhungen</span>
              <span className="text-gray-400">|</span>
              <span className="text-green-600">{totalDecrease} Senkungen</span>
              <span className="text-gray-400">|</span>
              <span className="text-gray-500">{totalUnchanged} unverändert</span>
              <span className="text-gray-400">|</span>
              <span className="text-gray-600">Ø Delta: {avgDelta.toFixed(2)}%</span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                    <th
                      scope="col"
                      className="text-left px-2 py-1.5 font-medium text-gray-600 dark:text-gray-400"
                    >
                      <button
                        type="button"
                        onClick={() => handleSort("kuerzel")}
                        className="flex items-center gap-1 text-left font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] rounded"
                        aria-label={`Nach Leistung sortieren ${
                          sortConfig?.key === "kuerzel"
                            ? sortConfig.direction === "asc"
                              ? "(aufsteigend)"
                              : "(absteigend)"
                            : ""
                        }`.trim()}
                      >
                        <span className="flex items-center gap-1">
                          Leistung
                          <svg
                            className="w-3 h-3 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4"
                            />
                          </svg>
                        </span>
                      </button>
                    </th>
                    <th className="text-right px-2 py-1.5 font-medium text-gray-600 dark:text-gray-400">
                      Punkte
                    </th>
                    <th className="text-right px-2 py-1.5 font-medium text-gray-600 dark:text-gray-400">
                      Aktuell
                    </th>
                    <th className="text-right px-2 py-1.5 font-medium text-gray-600 dark:text-gray-400">
                      Neu ab{" "}
                      {new Date(gueltigAb).toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </th>
                    <th className="text-right px-2 py-1.5 font-medium text-gray-600 dark:text-gray-400">
                      Delta
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 bg-white dark:bg-gray-900">
                  {displayedData.map((entry) => {
                    const deltaColor =
                      entry.deltaAbs > 0
                        ? "text-orange-600"
                        : entry.deltaAbs < 0
                          ? "text-green-600"
                          : "text-gray-400";
                    const deltaSign = entry.deltaAbs > 0 ? "+" : "";
                    const deltaArrow = entry.deltaAbs > 0 ? "↑" : entry.deltaAbs < 0 ? "↓" : "";
                    const deltaText = `${deltaSign}${(entry.deltaAbs / 100).toFixed(2)} € (${deltaSign}${entry.deltaProzent.toFixed(1)}%)`;

                    return (
                      <tr
                        key={entry.id}
                        className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                      >
                        <td className="px-2 py-1.5">
                          <div className="font-mono text-gray-500 text-xs">{entry.kuerzel}</div>
                          <div className="truncate max-w-xs">{entry.name}</div>
                        </td>
                        <td className="text-right px-2 py-1.5 text-gray-600 dark:text-gray-400">
                          {entry.punkte}
                        </td>
                        <td className="text-right px-2 py-1.5 text-gray-600 dark:text-gray-400">
                          {formatPriceEuro(entry.aktuellerPreis)}
                        </td>
                        <td className="text-right px-2 py-1.5 font-medium text-gray-900 dark:text-gray-50">
                          {formatPriceEuro(entry.neuerPreis)}
                        </td>
                        <td className="text-right px-2 py-1.5">
                          <div className="flex items-center justify-end gap-2">
                            <div className="text-right">
                              <span
                                className={deltaColor}
                                aria-label={`${entry.deltaAbs > 0 ? "Preiserhöhung" : entry.deltaAbs < 0 ? "Preissenkung" : "Keine Änderung"} ${deltaText}`}
                              >
                                {deltaArrow} {deltaText}
                              </span>
                            </div>
                            <div className="w-[60px] flex items-center justify-end">
                              <div
                                style={{
                                  width:
                                    maxDelta > 0
                                      ? `${Math.round((Math.abs(entry.deltaProzent) / maxDelta) * 60)}px`
                                      : "0px",
                                  height: "6px",
                                  backgroundColor:
                                    entry.deltaAbs > 0
                                      ? "#F97316"
                                      : entry.deltaAbs < 0
                                        ? "#10B981"
                                        : "#D1D5DB",
                                  borderRadius: "2px",
                                }}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {showAll && (
              <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium py-2 min-h-[44px]"
              >
                {expanded ? "Weniger anzeigen" : `Alle ${sortedData.length} anzeigen`}
              </button>
            )}
          </>
        ) : (
          <div className="py-4 text-center text-gray-400">Keine Vorschau verfügbar</div>
        )}
      </div>
    </div>
  );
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
            Punktwert speichern → Preise werden zum{" "}
            {form.gueltigAb
              ? new Date(form.gueltigAb).toLocaleDateString("de-DE", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })
              : ""}{" "}
            aktualisiert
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
        <OraiDatePicker
          label="Gültig ab"
          value={form.gueltigAb ? new Date(form.gueltigAb) : null}
          onChange={(date) => set("gueltigAb", date?.toISOString().split("T")[0] || "")}
        />
        {form.gueltigAb && form.gueltigAb < new Date().toISOString().split("T")[0]! && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            <svg
              className="w-4 h-4 flex-shrink-0"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>
              Das gewählte Datum liegt in der Vergangenheit. Rückwirkende Punktwertänderungen können
              Abrechnungsfehler verursachen.
            </span>
          </div>
        )}
        <Input
          label="Punktwert in EUR"
          type="number"
          value={form.punktwertEur}
          onChange={(e) => set("punktwertEur", e.target.value)}
          placeholder="0,0352"
          step="0.0001"
        />
        <p className="text-xs text-gray-500">Beispiel: 0,0352 EUR entspricht 352 Cent x10000</p>

        {/* Inline Impact Preview */}
        {form.punktwertEur && form.gueltigAb && (
          <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Preisauswirkung auf Leistungen:
            </h4>
            <InlineImpactPreview
              sgbTyp={form.sgbTyp}
              punktwertEur={form.punktwertEur}
              gueltigAb={form.gueltigAb}
            />
          </div>
        )}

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

function FuhrparkTab({
  onSaved,
  selectedTenantId,
}: { onSaved: (msg: string) => void; selectedTenantId: string | null }) {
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
    startMileage: "",
    notes: "",
  });
  const [logbookStartedAtDate, setLogbookStartedAtDate] = useState<Date | null | undefined>(
    new Date()
  );
  const [logbookStartedAtTime, setLogbookStartedAtTime] = useState(
    new Date().toTimeString().slice(0, 5)
  );
  const logbookStartedAt = useMemo(() => {
    if (!logbookStartedAtDate) return "";
    const d = new Date(logbookStartedAtDate);
    const [h, m] = logbookStartedAtTime.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString();
  }, [logbookStartedAtDate, logbookStartedAtTime]);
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
      }>("/api/v1/users?limit=1000");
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
        startedAt: logbookStartedAt
          ? new Date(logbookStartedAt).toISOString()
          : new Date().toISOString(),
        endedAt: null,
        startMileage: logbookForm.startMileage ? Number.parseFloat(logbookForm.startMileage) : null,
        endMileage: null,
        notes: logbookForm.notes || null,
      });
      setShowLogbookModal(false);
      setLogbookForm({
        userId: "",
        reason: "tour",
        startMileage: "",
        notes: "",
      });
      setLogbookStartedAtDate(new Date());
      setLogbookStartedAtTime(new Date().toTimeString().slice(0, 5));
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
              <div className="space-y-2">
                <OraiDatePicker
                  label="Startdatum"
                  value={logbookStartedAtDate}
                  onChange={setLogbookStartedAtDate}
                />
              </div>
              <div>
                <Input
                  label="Startzeit"
                  type="time"
                  value={logbookStartedAtTime}
                  onChange={(e) => setLogbookStartedAtTime(e.target.value)}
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
                <OraiDatePicker
                  label="Gültig ab"
                  value={driverForm.validFrom ? new Date(driverForm.validFrom) : null}
                  onChange={(date) =>
                    setDriverForm({
                      ...driverForm,
                      validFrom: date?.toISOString().split("T")[0] || "",
                    })
                  }
                />
              </div>
              <div>
                <OraiDatePicker
                  label="Gültig bis (optional)"
                  value={driverForm.validTo ? new Date(driverForm.validTo) : null}
                  onChange={(date) =>
                    setDriverForm({
                      ...driverForm,
                      validTo: date?.toISOString().split("T")[0] || "",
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

function MitarbeiterTab({
  onSaved,
  selectedTenantId,
}: { onSaved: (msg: string) => void; selectedTenantId: string | null }) {
  return (
    <div className="-mx-4 -mb-4">
      <div className="mx-4 mb-4 p-4 bg-[var(--brand-mist)] dark:bg-gray-800 rounded-lg border border-[var(--brand-ink)]/20 dark:border-gray-700">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          <strong>Qualifikationen und Dokumente</strong> verwalten Sie auf der{" "}
          <a href="/mitarbeitende" className="text-[var(--brand-ink)] underline font-medium">
            Mitarbeitende-Seite
          </a>
          .
        </p>
      </div>
      <StaffList />
    </div>
  );
}

// ─── Tab 5: TI & Abrechnung ───────────────────────────────────────────────────

interface TiAbrechnungFormData {
  ikNumber: string;
  kimAddress: string;
  tiGatewayProvider: "rise" | "famedly" | "akquinet" | "eigener" | "";
  smcbCardId: string;
  approvedKassen: string;
  billingAgencyName: string;
  billingAgencyIk: string;
}

function validateIkNummerModulo10(value: string): string | null {
  if (!value) return null;
  if (!/^\d{9}$/.test(value)) {
    return "IK-Nummer muss genau 9 Ziffern enthalten";
  }

  const digits = value.split("").map((d) => Number.parseInt(d, 10));
  const checkDigit = digits[8];
  const sum = digits.slice(0, 8).reduce((acc, digit, index) => {
    const weight = index % 2 === 0 ? 2 : 1;
    const product = digit * weight;
    return acc + (product > 9 ? product - 9 : product);
  }, 0);

  const calculatedCheckDigit = (10 - (sum % 10)) % 10;

  if (calculatedCheckDigit !== checkDigit) {
    return `Ungültige IK-Nummer: Prüfziffer sollte ${calculatedCheckDigit} sein, ist aber ${checkDigit}`;
  }

  return null;
}

function validateKimAddress(value: string): string | null {
  if (!value) return null;
  const kimRegex = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.kim\.telematik$/;
  if (!kimRegex.test(value)) {
    return "KIM-Adresse muss das Format <name>@<domain>.kim.telematik haben";
  }
  return null;
}

function TiAbrechnungTab({
  tenant,
  onSaved,
}: {
  tenant: TenantData | null;
  onSaved: (msg: string) => void;
}) {
  const cfg = tenant?.config;
  const [form, setForm] = useState<TiAbrechnungFormData>({
    ikNumber: tenant?.ikNummer ?? cfg?.ikNumber ?? "",
    kimAddress: (cfg?.kimAddress as string) ?? "",
    tiGatewayProvider:
      (cfg?.tiGatewayProvider as "rise" | "famedly" | "akquinet" | "eigener") ?? "",
    smcbCardId: (cfg?.smcbCardId as string) ?? "",
    approvedKassen: (cfg?.approvedKassen as string) ?? "",
    billingAgencyName: (cfg?.billingAgencyName as string) ?? "",
    billingAgencyIk: (cfg?.billingAgencyIk as string) ?? "",
  });
  const [initialSnapshot, setInitialSnapshot] = useState<TiAbrechnungFormData | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    if (tenant && initialSnapshot === null) {
      const snapshot = {
        ikNumber: tenant?.ikNummer ?? "",
        kimAddress: (cfg?.kimAddress as string) ?? "",
        tiGatewayProvider:
          (cfg?.tiGatewayProvider as "rise" | "famedly" | "akquinet" | "eigener") ?? "",
        smcbCardId: (cfg?.smcbCardId as string) ?? "",
        approvedKassen: (cfg?.approvedKassen as string) ?? "",
        billingAgencyName: (cfg?.billingAgencyName as string) ?? "",
        billingAgencyIk: (cfg?.billingAgencyIk as string) ?? "",
      };
      setInitialSnapshot(snapshot);
      setForm(snapshot);
    }
  }, [tenant, cfg, initialSnapshot]);

  const isDirty =
    initialSnapshot !== null &&
    (form.ikNumber !== initialSnapshot.ikNumber ||
      form.kimAddress !== initialSnapshot.kimAddress ||
      form.tiGatewayProvider !== initialSnapshot.tiGatewayProvider ||
      form.smcbCardId !== initialSnapshot.smcbCardId ||
      form.approvedKassen !== initialSnapshot.approvedKassen ||
      form.billingAgencyName !== initialSnapshot.billingAgencyName ||
      form.billingAgencyIk !== initialSnapshot.billingAgencyIk);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function set(field: keyof TiAbrechnungFormData, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const errors: Record<string, string | undefined> = {};

    if (!form.ikNumber) {
      errors.ikNumber = "Dieses Feld ist erforderlich";
    } else {
      const ikError = validateIkNummerModulo10(form.ikNumber);
      if (ikError) errors.ikNumber = ikError;
    }

    if (!form.kimAddress) {
      errors.kimAddress = "Dieses Feld ist erforderlich";
    } else {
      const kimError = validateKimAddress(form.kimAddress);
      if (kimError) errors.kimAddress = kimError;
    }

    if (!form.tiGatewayProvider) {
      errors.tiGatewayProvider = "Dieses Feld ist erforderlich";
    }

    if (!form.smcbCardId) {
      errors.smcbCardId = "Dieses Feld ist erforderlich";
    }

    if (!form.approvedKassen) {
      errors.approvedKassen = "Dieses Feld ist erforderlich";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSaving(true);
    try {
      await apiClient.put("/api/v1/settings/tenant/config", {
        ikNumber: form.ikNumber || null,
        kimAddress: form.kimAddress || null,
        tiGatewayProvider: form.tiGatewayProvider || null,
        smcbCardId: form.smcbCardId || null,
        approvedKassen: form.approvedKassen || null,
        billingAgencyName: form.billingAgencyName || null,
        billingAgencyIk: form.billingAgencyIk || null,
      });
      setInitialSnapshot(form);
      onSaved("TI & Abrechnung Daten gespeichert");
    } catch {
      setError("Fehler beim Speichern. Bitte erneut versuchen.");
    } finally {
      setSaving(false);
    }
  }

  const tiGatewayOptions = [
    { value: "rise", label: "Rise Health" },
    { value: "famedly", label: "Famedly" },
    { value: "akquinet", label: "akquinet" },
    { value: "eigener", label: "Eigener Gateway" },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">
              TI-Konnektivität
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="ik-number"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                IK-Nummer <span className="text-red-600">*</span>
              </label>
              <Input
                id="ik-number"
                value={form.ikNumber}
                onChange={(e) => {
                  set("ikNumber", e.target.value);
                  if (fieldErrors.ikNumber) setFieldErrors({ ...fieldErrors, ikNumber: undefined });
                }}
                placeholder="123456789"
                maxLength={9}
                pattern="\d{9}"
              />
              {fieldErrors.ikNumber && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.ikNumber}</p>
              )}
              <p className="text-xs text-gray-500">
                9-stellige IK-Nummer mit Prüfziffer (Modulo-10-Verfahren)
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="kim-address"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                KIM-Adresse <span className="text-red-600">*</span>
              </label>
              <Input
                id="kim-address"
                value={form.kimAddress}
                onChange={(e) => {
                  set("kimAddress", e.target.value);
                  if (fieldErrors.kimAddress)
                    setFieldErrors({ ...fieldErrors, kimAddress: undefined });
                }}
                placeholder="praxis@domain.kim.telematik"
              />
              {fieldErrors.kimAddress && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.kimAddress}</p>
              )}
              <p className="text-xs text-gray-500">Format: name@domain.kim.telematik</p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="ti-gateway-provider"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                TI-Gateway-Provider <span className="text-red-600">*</span>
              </label>
              <select
                id="ti-gateway-provider"
                value={form.tiGatewayProvider}
                onChange={(e) => {
                  set("tiGatewayProvider", e.target.value);
                  if (fieldErrors.tiGatewayProvider)
                    setFieldErrors({ ...fieldErrors, tiGatewayProvider: undefined });
                }}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              >
                <option value="">Bitte auswählen</option>
                {tiGatewayOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {fieldErrors.tiGatewayProvider && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.tiGatewayProvider}</p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="smcb-card-id"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                SMC-B-Karten-ID <span className="text-red-600">*</span>
              </label>
              <Input
                id="smcb-card-id"
                value={form.smcbCardId}
                onChange={(e) => {
                  set("smcbCardId", e.target.value);
                  if (fieldErrors.smcbCardId)
                    setFieldErrors({ ...fieldErrors, smcbCardId: undefined });
                }}
                placeholder="SMC-B Karten-ID"
              />
              {fieldErrors.smcbCardId && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.smcbCardId}</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">Abrechnung</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <label
                htmlFor="approved-kassen"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Zugelassene Kassen <span className="text-red-600">*</span>
              </label>
              <textarea
                id="approved-kassen"
                value={form.approvedKassen}
                onChange={(e) => {
                  set("approvedKassen", e.target.value);
                  if (fieldErrors.approvedKassen)
                    setFieldErrors({ ...fieldErrors, approvedKassen: undefined });
                }}
                placeholder="IK-Nummern durch Komma getrennt (z.B. 123456789, 987654321)"
                rows={4}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] resize-none"
              />
              {fieldErrors.approvedKassen && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.approvedKassen}</p>
              )}
              <p className="text-xs text-gray-500">
                IK-Nummern der zugelassenen Krankenkassen (kommagetrennt)
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="billing-agency-name"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Abrechnungsstelle
              </label>
              <Input
                id="billing-agency-name"
                value={form.billingAgencyName}
                onChange={(e) => set("billingAgencyName", e.target.value)}
                placeholder="Name der Abrechnungsstelle"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="billing-agency-ik"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Abrechnungsstelle IK
              </label>
              <Input
                id="billing-agency-ik"
                value={form.billingAgencyIk}
                onChange={(e) => set("billingAgencyIk", e.target.value)}
                placeholder="IK-Nummer der Abrechnungsstelle"
                maxLength={9}
                pattern="\d{9}"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        {isDirty && (
          <output aria-live="polite" className="flex items-center gap-1.5 text-sm">
            <span className="w-2 h-2 rounded-full bg-[var(--status-warning-text-light)] dark:bg-[var(--status-warning-text-dark)]" />
            <span className="text-[var(--status-warning-text-light)] dark:text-[var(--status-warning-text-dark)] font-medium">
              Nicht gespeicherte Änderungen
            </span>
          </output>
        )}
        <Button
          type="submit"
          variant="primary"
          isLoading={saving}
          disabled={!isDirty}
          aria-disabled={!isDirty}
        >
          Speichern
        </Button>
      </div>
    </form>
  );
}

// ─── Tenant Selector ──────────────────────────────────────────────────────────

function TenantSelector({
  selectedTenantId,
  onSwitch,
}: {
  selectedTenantId: string | null;
  onSwitch: (tenantId: string, tenantName: string) => Promise<void>;
}) {
  const { tenants } = useTenant();
  const [open, setOpen] = useState(false);

  const activeTenant = tenants.find((t) => t.id === selectedTenantId) ?? tenants[0];
  const showSelector = tenants.length > 1;

  if (!showSelector) return null;

  const handleSelect = async (id: string, name: string) => {
    setOpen(false);
    await onSwitch(id, name);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-left text-sm transition-colors hover:border-[var(--brand-ink)] dark:hover:border-gray-500 min-h-[44px]"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <svg
          className="w-4 h-4 text-gray-400 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
          />
        </svg>
        <span className="flex-1 truncate font-medium text-gray-900 dark:text-gray-50">
          {activeTenant?.name ?? "Mandant auswählen"}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
            role="button"
            tabIndex={0}
            aria-label="Overlay schließen"
          />
          <div className="absolute z-50 mt-1 w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg py-1 max-h-60 overflow-y-auto">
            {tenants.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelect(t.id, t.name)}
                className={`w-full text-left px-3 py-2.5 text-sm transition-colors hover:bg-gray-100 dark:hover:bg-gray-700 min-h-[44px] ${
                  t.id === selectedTenantId
                    ? "bg-[var(--brand-mist)] dark:bg-gray-700 font-medium text-[var(--brand-ink)] dark:text-gray-200"
                    : "text-gray-700 dark:text-gray-300"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Qualifikationskatalog ──────────────────────────────────────────────

function QualifikationskatalogTab({
  onSaved,
  selectedTenantId,
  tenantBundesland,
}: {
  onSaved: (msg: string) => void;
  selectedTenantId: string | null;
  tenantBundesland?: string;
}) {
  const [items, setItems] = useState<Vollkostensatz[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<VollkostensatzFormData | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [allQualifications, setAllQualifications] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!selectedTenantId) return;
    setLoading(true);
    apiClient
      .get<{ data: Vollkostensatz[] }>(`/api/v1/tenants/${selectedTenantId}/vollkostensaetze`)
      .then((res) => {
        setItems(res.data || []);
        const quals = res.data?.map((item) => ({
          id: item.qualificationId,
          name: item.qualificationName,
        }));
        setAllQualifications(quals || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedTenantId]);

  useEffect(() => {
    if (!tenantBundesland) return;
    getCatalogQualifications(tenantBundesland)
      .then((catQuals) => {
        setAllQualifications((prev) => {
          const existingIds = new Set(prev.map((q) => q.id));
          const newQuals = catQuals
            .filter((q) => !existingIds.has(q.id))
            .map((q) => ({
              id: q.id,
              name: q.name,
            }));
          return [...prev, ...newQuals];
        });
      })
      .catch(() => {});
  }, [tenantBundesland]);

  async function handleCreate() {
    setFormData({
      qualificationId: "",
      rateEurPerHour: "",
      gueltigAb: new Date().toISOString().split("T")[0]!,
    });
    setEditingId(null);
    setShowModal(true);
  }

  async function handleEdit(item: Vollkostensatz) {
    setFormData({
      qualificationId: item.qualificationId,
      rateEurPerHour: item.rateEurPerHour.toString(),
      gueltigAb: new Date(item.gueltigAb).toISOString().split("T")[0]!,
    });
    setEditingId(item.id);
    setShowModal(true);
  }

  async function handleDelete(item: Vollkostensatz) {
    if (!selectedTenantId || !confirm("Diesen Eintrag wirklich löschen?")) return;
    try {
      await apiClient.delete(`/api/v1/tenants/${selectedTenantId}/vollkostensaetze/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      onSaved("Eintrag gelöscht");
    } catch {
      onSaved("Fehler beim Löschen");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!formData || !selectedTenantId) return;

    setSaving(true);
    try {
      const payload = {
        qualificationId: formData.qualificationId,
        rateEurPerHour: Number.parseFloat(formData.rateEurPerHour.replace(",", ".")),
        gueltigAb: formData.gueltigAb,
      };

      if (editingId) {
        const result = await apiClient.put<{ data: Vollkostensatz }>(
          `/api/v1/tenants/${selectedTenantId}/vollkostensaetze/${editingId}`,
          payload
        );
        setItems((prev) => prev.map((i) => (i.id === editingId ? { ...i, ...result.data } : i)));
        onSaved("Eintrag aktualisiert");
      } else {
        const result = await apiClient.post<{ data: Vollkostensatz }>(
          `/api/v1/tenants/${selectedTenantId}/vollkostensaetze`,
          payload
        );
        setItems((prev) => [...prev, result.data]);
        onSaved("Eintrag erstellt");
      }
      setShowModal(false);
    } catch {
      onSaved("Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  }

  function handleReset(item: Vollkostensatz) {
    if (!selectedTenantId) return;
    if (!confirm("Diesen Eintrag auf Standard zurücksetzen?")) return;
    apiClient
      .delete(`/api/v1/tenants/${selectedTenantId}/vollkostensaetze/${item.id}`)
      .then(() => {
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, rateEurPerHour: 0, isDefault: true } : i))
        );
        onSaved("Auf Standard zurückgesetzt");
      })
      .catch(() => {
        onSaved("Fehler beim Zurücksetzen");
      });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">
            Qualifikationskatalog
          </h2>
          <p className="text-sm text-gray-500">
            Verwaltung der mandantenspezifischen Vollkostensätze nach Qualifikation
          </p>
        </div>
        <Button type="button" variant="primary" size="sm" onClick={handleCreate}>
          + Eintrag hinzufügen
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center text-gray-400 text-sm">
          Keine Einträge im Qualifikationskatalog vorhanden
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                  Qualifikation
                </th>
                <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                  Empfehlung
                </th>
                <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                  Mandanten-Rate
                </th>
                <th className="text-right px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                  Gültig ab
                </th>
                <th className="text-center px-4 py-3 font-medium text-gray-600 dark:text-gray-400">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900">
              {items.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-gray-50">
                        {item.qualificationName}
                      </span>
                      {item.isDefault && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                          Standard
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-right px-4 py-3 text-gray-600 dark:text-gray-400">
                    {(item.rateEurPerHour || 0).toFixed(2).replace(".", ",")} €/h
                  </td>
                  <td className="text-right px-4 py-3 font-medium text-gray-900 dark:text-gray-50">
                    {item.isDefault ? (
                      <span className="text-gray-400">Standard</span>
                    ) : (
                      `${item.rateEurPerHour.toFixed(2).replace(".", ",")} €/h`
                    )}
                  </td>
                  <td className="text-right px-4 py-3 text-gray-600 dark:text-gray-400">
                    {new Date(item.gueltigAb).toLocaleDateString("de-DE")}
                  </td>
                  <td className="text-center px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      {!item.isDefault ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEdit(item)}
                            className="text-xs text-[var(--brand-ink)] dark:text-gray-400 hover:underline"
                          >
                            Bearbeiten
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReset(item)}
                            className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            title="Auf Standard zurücksetzen"
                          >
                            Zurücksetzen
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEdit(item)}
                          className="text-xs text-[var(--brand-ink)] dark:text-gray-400 hover:underline"
                        >
                          Überschreiben
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && formData && (
        <Modal
          isOpen
          onClose={() => setShowModal(false)}
          title={editingId ? "Eintrag bearbeiten" : "Neuer Eintrag"}
          footer={
            <div className="flex gap-2 justify-end">
              <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>
                Abbrechen
              </Button>
              <Button type="submit" form="vollkostensatz-form" variant="primary" isLoading={saving}>
                {editingId ? "Speichern" : "Erstellen"}
              </Button>
            </div>
          }
        >
          <form id="vollkostensatz-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="qualificationId"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Qualifikation
              </label>
              <select
                id="qualificationId"
                value={formData.qualificationId}
                onChange={(e) =>
                  setFormData((prev) => prev && { ...prev, qualificationId: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                required
              >
                <option value="">Bitte wählen…</option>
                {allQualifications.map((qual) => (
                  <option key={qual.id} value={qual.id}>
                    {qual.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="rateEurPerHour"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                >
                  Rate (€/h)
                </label>
                <input
                  id="rateEurPerHour"
                  type="number"
                  step="0.01"
                  value={formData.rateEurPerHour}
                  onChange={(e) =>
                    setFormData((prev) => prev && { ...prev, rateEurPerHour: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="gueltigAb"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                >
                  Gültig ab
                </label>
                <input
                  id="gueltigAb"
                  type="date"
                  value={formData.gueltigAb}
                  onChange={(e) =>
                    setFormData((prev) => prev && { ...prev, gueltigAb: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                  required
                />
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// ─── Tab: Tageszeit-Blöcke ───────────────────────────────────────────────────

function TagesblöckeTab({
  onSaved,
  selectedTenantId,
}: {
  onSaved: (msg: string) => void;
  selectedTenantId: string | null;
}) {
  const [items, setItems] = useState<BlockConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newBlock, setNewBlock] = useState<BlockConfigFormData>({
    name: "",
    zeitfensterVon: "08:00",
    zeitfensterBis: "12:00",
    isAktiviert: true,
  });

  useEffect(() => {
    if (!selectedTenantId) return;
    setLoading(true);
    apiClient
      .get<BlockConfig[]>(`/api/v1/companies/${selectedTenantId}/leistungsplanung-config`)
      .then((data) => setItems(data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [selectedTenantId]);

  async function handlePatch(id: string, field: Partial<BlockConfig>) {
    if (!selectedTenantId) return;
    setSavingId(id);
    try {
      const updated = await apiClient.patch<BlockConfig>(
        `/api/v1/companies/${selectedTenantId}/leistungsplanung-config/${id}`,
        field
      );
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...updated } : i)));
      onSaved("Gespeichert");
    } catch {
      onSaved("Fehler beim Speichern");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!selectedTenantId || !confirm("Block wirklich löschen?")) return;
    try {
      await apiClient.delete(`/api/v1/companies/${selectedTenantId}/leistungsplanung-config/${id}`);
      setItems((prev) => prev.filter((i) => i.id !== id));
      onSaved("Block gelöscht");
    } catch {
      onSaved("Fehler beim Löschen");
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTenantId) return;
    setAdding(true);
    try {
      const created = await apiClient.put<BlockConfig>(
        `/api/v1/companies/${selectedTenantId}/leistungsplanung-config`,
        { ...newBlock, sortOrder: items.length }
      );
      setItems((prev) => [...prev, created]);
      setNewBlock({
        name: "",
        zeitfensterVon: "08:00",
        zeitfensterBis: "12:00",
        isAktiviert: true,
      });
      onSaved("Block hinzugefügt");
    } catch {
      onSaved("Fehler beim Erstellen");
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-gray-400 text-sm">Lädt…</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-50">
          Tageszeit-Blöcke
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Definieren Sie die Zeitfenster für die Leistungsplanung.
        </p>
      </div>

      <div className="space-y-2">
        {items.length === 0 && (
          <p className="text-sm text-gray-400 py-4 text-center">Noch keine Blöcke definiert.</p>
        )}
        {items.map((item) => (
          <BlockRow
            key={item.id}
            item={item}
            saving={savingId === item.id}
            onPatch={(field) => handlePatch(item.id, field)}
            onDelete={() => handleDelete(item.id)}
          />
        ))}
      </div>

      <form
        onSubmit={handleAdd}
        className="border border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-4 space-y-3"
      >
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Neuen Block hinzufügen
        </p>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[140px]">
            <label
              htmlFor="new-block-name"
              className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
            >
              Name
            </label>
            <input
              id="new-block-name"
              type="text"
              required
              value={newBlock.name}
              onChange={(e) => setNewBlock((p) => ({ ...p, name: e.target.value }))}
              placeholder="z.B. Frühdienst"
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="new-block-von"
              className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
            >
              Von
            </label>
            <input
              id="new-block-von"
              type="time"
              required
              value={newBlock.zeitfensterVon}
              onChange={(e) => setNewBlock((p) => ({ ...p, zeitfensterVon: e.target.value }))}
              className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            />
          </div>
          <div>
            <label
              htmlFor="new-block-bis"
              className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1"
            >
              Bis
            </label>
            <input
              id="new-block-bis"
              type="time"
              required
              value={newBlock.zeitfensterBis}
              onChange={(e) => setNewBlock((p) => ({ ...p, zeitfensterBis: e.target.value }))}
              className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            />
          </div>
          <Button type="submit" variant="primary" isLoading={adding} className="min-h-[44px]">
            + Block hinzufügen
          </Button>
        </div>
      </form>
    </div>
  );
}

function BlockRow({
  item,
  saving,
  onPatch,
  onDelete,
}: {
  item: BlockConfig;
  saving: boolean;
  onPatch: (field: Partial<BlockConfig>) => void;
  onDelete: () => void;
}) {
  const [name, setName] = useState(item.name);
  const [von, setVon] = useState(item.zeitfensterVon);
  const [bis, setBis] = useState(item.zeitfensterBis);

  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => name !== item.name && onPatch({ name })}
        className="flex-1 min-w-[120px] rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
        aria-label="Name des Blocks"
      />
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500">Von</span>
        <input
          type="time"
          value={von}
          onChange={(e) => setVon(e.target.value)}
          onBlur={() => von !== item.zeitfensterVon && onPatch({ zeitfensterVon: von })}
          className="rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
          aria-label="Zeitfenster von"
        />
        <span className="text-xs text-gray-500">Bis</span>
        <input
          type="time"
          value={bis}
          onChange={(e) => setBis(e.target.value)}
          onBlur={() => bis !== item.zeitfensterBis && onPatch({ zeitfensterBis: bis })}
          className="rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
          aria-label="Zeitfenster bis"
        />
      </div>
      <ToggleSwitch
        checked={item.isAktiviert}
        onCheckedChange={(v) => onPatch({ isAktiviert: v })}
        label="Aktiv"
      />
      {saving && <span className="text-xs text-gray-400">…</span>}
      <button
        type="button"
        onClick={onDelete}
        className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
        aria-label="Block löschen"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function MeinPflegedienstContent({
  initialTab,
}: {
  initialTab: Tab;
}) {
  const { tenants, activeTenantId, switchTo } = useTenant();
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [tenant, setTenant] = useState<TenantData | null>(null);
  const [loadingTenant, setLoadingTenant] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(activeTenantId);
  const [selectedTenantName, setSelectedTenantName] = useState<string>(() => {
    return tenants.find((t) => t.id === activeTenantId)?.name ?? "";
  });
  const [tenantDataVersion, setTenantDataVersion] = useState(0);

  useEffect(() => {
    if (activeTenantId && !selectedTenantId) {
      setSelectedTenantId(activeTenantId);
      const name = tenants.find((t) => t.id === activeTenantId)?.name ?? "";
      setSelectedTenantName(name);
    }
  }, [activeTenantId, tenants, selectedTenantId]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tenantDataVersion is a manual refetch trigger
  useEffect(() => {
    setLoadingTenant(true);
    apiClient
      .get<TenantData>("/api/v1/settings/tenant")
      .then((data) => {
        setTenant(data);
        setSelectedTenantName(data.name);
      })
      .catch(() => {})
      .finally(() => setLoadingTenant(false));
  }, [tenantDataVersion]);

  const handleTenantSwitch = useCallback(
    async (tenantId: string, tenantName: string) => {
      await switchTo(tenantId);
      setSelectedTenantId(tenantId);
      setSelectedTenantName(tenantName);
      setTenantDataVersion((v) => v + 1);
    },
    [switchTo]
  );

  const clearToast = useCallback(() => setToast(null), []);

  // Unsaved changes guard state
  const [pendingTab, setPendingTab] = useState<Tab | null>(null);
  const [showUnsavedModal, setShowUnsavedModal] = useState(false);
  const [orgDirty, setOrgDirty] = useState(false);

  const handleTabChange = useCallback(
    (newTab: Tab) => {
      if (orgDirty && newTab !== activeTab) {
        setPendingTab(newTab);
        setShowUnsavedModal(true);
      } else {
        setActiveTab(newTab);
      }
    },
    [orgDirty, activeTab]
  );

  const handleConfirmLeave = useCallback(() => {
    setShowUnsavedModal(false);
    if (pendingTab) {
      setActiveTab(pendingTab);
      setPendingTab(null);
    }
  }, [pendingTab]);

  const handleCancelLeave = useCallback(() => {
    setShowUnsavedModal(false);
    setPendingTab(null);
  }, []);

  const showSelector = tenants.length > 1;

  return (
    <div
      className="w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-8 py-6 space-y-0"
      style={{ backgroundColor: "var(--surface-page)" }}
    >
      <div className="mb-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm mb-2">
          <span className="text-gray-400 dark:text-gray-500">Mein Pflegedienst</span>
          {selectedTenantName && (
            <>
              <svg
                className="w-3 h-3 text-gray-300 dark:text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
              <span className="text-gray-600 dark:text-gray-400">{selectedTenantName}</span>
            </>
          )}
        </nav>
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-50">Mein Pflegedienst</h1>
        <p className="text-sm text-gray-500 mt-1">
          Stammdaten, Leistungskatalog und Fuhrpark verwalten
        </p>
      </div>

      {showSelector && (
        <div className="mb-4">
          <TenantSelector selectedTenantId={selectedTenantId} onSwitch={handleTenantSwitch} />
        </div>
      )}

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700">
        <TabBar active={activeTab} onChange={handleTabChange} />

        <div className="p-4 md:p-6 @container">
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
                onDirtyChange={setOrgDirty}
              />
            ))}
          {activeTab === "leistungen" && (
            <LeistungenTab onSaved={setToast} selectedTenantId={selectedTenantId} />
          )}
          {activeTab === "fuhrpark" && (
            <FuhrparkTab onSaved={setToast} selectedTenantId={selectedTenantId} />
          )}
          {activeTab === "mitarbeiter" && (
            <MitarbeiterTab onSaved={setToast} selectedTenantId={selectedTenantId} />
          )}
          {activeTab === "ti-abrechnung" && <TiAbrechnungTab tenant={tenant} onSaved={setToast} />}
          {activeTab === "vollkostensaetze" && (
            <QualifikationskatalogTab
              onSaved={setToast}
              selectedTenantId={selectedTenantId}
              tenantBundesland={tenant?.bundesland}
            />
          )}
          {activeTab === "tageszeit-blöcke" && (
            <TagesblöckeTab onSaved={setToast} selectedTenantId={selectedTenantId} />
          )}
        </div>
      </div>

      {toast && <Toast message={toast} onDone={clearToast} />}

      <UnsavedChangesModal
        isOpen={showUnsavedModal}
        onConfirm={handleConfirmLeave}
        onCancel={handleCancelLeave}
      />
    </div>
  );
}

function MeinPflegedienstPageWithSearchParams() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as Tab) || "organisation";
  return <MeinPflegedienstContent initialTab={initialTab} />;
}

export default function MeinPflegedienstPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-gray-500">Lädt…</div>}>
      <MeinPflegedienstPageWithSearchParams />
    </Suspense>
  );
}
