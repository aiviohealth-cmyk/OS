"use client";

import React, { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Badge } from "../atoms/Badge";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { usePatient, usePatients, pflegeGradLabel, type PatientDetail as PatientDetailType } from "@/hooks/usePatients";
import { LeistungsplanungOverview } from "../leistungsplanung/screens/LeistungsplanungOverview";

type Tab = "stammdaten" | "leistungsplanung" | "dokumente" | "pflegedokumentation";

const PFLEGEGRAD_OPTIONS = ["pg0", "pg1", "pg2", "pg3", "pg4", "pg5"] as const;
const STATUS_OPTIONS = [
  { value: "active", label: "Aktiv" },
  { value: "inactive", label: "Inaktiv" },
  { value: "deceased", label: "Verstorben" },
] as const;

interface EditableField {
  key: keyof PatientDetailType;
  label: string;
  type?: "text" | "date" | "select" | "tel" | "email" | "textarea" | "number";
  options?: { value: string; label: string }[];
}

const STAMMDATEN_FIELDS: EditableField[] = [
  { key: "firstName", label: "Vorname" },
  { key: "lastName", label: "Nachname" },
  { key: "dateOfBirth", label: "Geburtsdatum", type: "date" },
  {
    key: "gender",
    label: "Geschlecht",
    type: "select",
    options: [
      { value: "male", label: "Männlich" },
      { value: "female", label: "Weiblich" },
      { value: "other", label: "Divers" },
    ],
  },
  {
    key: "pflegeGrad",
    label: "Pflegegrad",
    type: "select",
    options: PFLEGEGRAD_OPTIONS.map((pg) => ({ value: pg, label: pflegeGradLabel(pg) })),
  },
  { key: "pflegeGradSince", label: "Pflegegrad seit", type: "date" },
  { key: "street", label: "Straße" },
  { key: "houseNumber", label: "Hausnummer" },
  { key: "postalCode", label: "PLZ" },
  { key: "city", label: "Stadt" },
  { key: "phone", label: "Telefon", type: "tel" },
  { key: "email", label: "E-Mail", type: "email" },
  { key: "versichertenNummer", label: "Versichertennummer" },
  {
    key: "status",
    label: "Status",
    type: "select",
    options: STATUS_OPTIONS as unknown as { value: string; label: string }[],
  },
  { key: "notes", label: "Notizen", type: "textarea" },
];

const HAUSARZT_FIELDS: EditableField[] = [
  { key: "hausarztName", label: "Name" },
  { key: "hausarztAdresse", label: "Adresse" },
  { key: "hausarztTelefon", label: "Telefon", type: "tel" },
  { key: "hausarztFax", label: "Fax", type: "tel" },
  { key: "lanr", label: "LANR (Arztnummer)" },
];

const VERTRETER_FIELDS: EditableField[] = [
  {
    key: "vertreterTyp",
    label: "Art der Vertretung",
    type: "select",
    options: [
      { value: "betreuer", label: "Gesetzlicher Betreuer" },
      { value: "vorsorgevollmacht", label: "Vorsorgevollmacht" },
      { value: "elternteil", label: "Elternteil" },
      { value: "keine", label: "Keine" },
    ],
  },
  { key: "rechtlicherVertreterName", label: "Name des Vertreters" },
  { key: "rechtlicherVertreterTelefon", label: "Telefon des Vertreters", type: "tel" },
  { key: "bevollmaechtigterName", label: "Bevollmächtigter Name" },
  { key: "bevollmaechtigterTelefon", label: "Bevollmächtigter Telefon", type: "tel" },
  { key: "betreuungsbeschlussReferenz", label: "Betreuungsbeschluss-Aktenzeichen" },
];

const ABRECHNUNG_FIELDS: EditableField[] = [
  {
    key: "kostentraegerTyp",
    label: "Kostenträger-Typ",
    type: "select",
    options: [
      { value: "gkv", label: "GKV (Gesetzliche Krankenversicherung)" },
      { value: "pkv", label: "PKV (Private Krankenversicherung)" },
      { value: "beihilfe", label: "Beihilfe" },
      { value: "selbstzahler", label: "Selbstzahler" },
    ],
  },
  {
    key: "kassengruppe",
    label: "Kassengruppe (nur GKV)",
    type: "select",
    options: [
      { value: "aok", label: "AOK" },
      { value: "bkk", label: "BKK" },
      { value: "ersatzkasse", label: "Ersatzkasse" },
      { value: "ikk", label: "IKK" },
      { value: "sonstige", label: "Sonstige" },
    ],
  },
  { key: "genehmigungsNummer", label: "KV-Genehmigungsnummer" },
  { key: "genehmigteStundenProWoche", label: "Genehmigte Stunden/Woche", type: "number" },
  { key: "zuzahlungsbefreiungBis", label: "Zuzahlungsbefreiung bis", type: "date" },
];

const DSGVO_FIELDS: EditableField[] = [
  { key: "versichertenGruppenSchluessel", label: "Versicherten-Gruppen-Schlüssel (DTA §302)" },
  { key: "bewertungsinstanz", label: "Bewertungsinstanz (MDK-Region)" },
];

function StammdatenTab({
  patient,
  onUpdate,
}: {
  patient: PatientDetailType;
  onUpdate: (data: Partial<PatientDetailType>) => Promise<void>;
}) {
  const [editingField, setEditingField] = useState<keyof PatientDetailType | null>(null);
  const [fieldValue, setFieldValue] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  const startEdit = (field: EditableField) => {
    const val = patient[field.key];
    setFieldValue(val != null ? String(val) : "");
    setEditingField(field.key);
  };

  const cancelEdit = () => {
    setEditingField(null);
    setFieldValue("");
  };

  const saveField = async (field: EditableField) => {
    setIsSaving(true);
    try {
      let value: unknown = fieldValue || null;
      if (field.type === "number" && fieldValue !== "") {
        value = parseFloat(fieldValue);
      }
      await onUpdate({ [field.key]: value });
      setEditingField(null);
    } catch {
      // error shown via toast/alert
    } finally {
      setIsSaving(false);
    }
  };

  const toggleBoolean = async (key: keyof PatientDetailType, current: boolean | undefined) => {
    setIsSaving(true);
    try {
      await onUpdate({ [key]: !current });
    } catch {
      // error shown via toast/alert
    } finally {
      setIsSaving(false);
    }
  };

  const renderField = (field: EditableField) => {
    const value = patient[field.key];
    const isEditing = editingField === field.key;

    return (
      <div key={field.key} className="flex items-start justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800 last:border-0">
        <div className="flex-1 min-w-0">
          <p className="text-caption font-medium text-slate-500 dark:text-slate-400">
            {field.label}
          </p>
          {isEditing ? (
            <div className="flex gap-2 mt-1">
              {field.type === "select" && field.options ? (
                <select
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="flex-1 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">— Bitte wählen —</option>
                  {field.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : field.type === "textarea" ? (
                <textarea
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  rows={3}
                  className="flex-1 text-body rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              ) : (
                <Input
                  id={`edit-${field.key}`}
                  type={field.type === "number" ? "number" : (field.type ?? "text")}
                  value={fieldValue}
                  onChange={(e) => setFieldValue(e.target.value)}
                  className="flex-1"
                  autoFocus
                />
              )}
              <Button
                size="sm"
                onClick={() => saveField(field)}
                isLoading={isSaving}
                disabled={isSaving}
              >
                ✓
              </Button>
              <Button size="sm" variant="ghost" onClick={cancelEdit} disabled={isSaving}>
                ✕
              </Button>
            </div>
          ) : (
            <p className="text-body text-slate-900 dark:text-slate-50">
              {field.type === "select" && field.options
                ? (field.options.find((o) => o.value === String(value ?? ""))?.label ?? (value != null ? String(value) : "—"))
                : (value != null && value !== "" ? String(value) : "—")}
            </p>
          )}
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={() => startEdit(field)}
            className="text-caption text-primary-500 hover:text-primary-700 dark:hover:text-primary-300 transition-colors shrink-0 mt-4"
            aria-label={`${field.label} bearbeiten`}
          >
            Bearbeiten
          </button>
        )}
      </div>
    );
  };

  const age = Math.floor(
    (Date.now() - new Date(patient.dateOfBirth).getTime()) / (1000 * 60 * 60 * 24 * 365.25)
  );

  const showKassengruppe = patient.kostentraegerTyp === "gkv";
  const hasVertreter = patient.vertreterTyp && patient.vertreterTyp !== "keine";

  return (
    <div className="space-y-4">
      {/* Basisdaten */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              {patient.firstName} {patient.lastName}
            </h2>
            <div className="flex gap-2">
              <Badge variant="info" size="sm">
                {pflegeGradLabel(patient.pflegeGrad)}
              </Badge>
              <Badge
                variant={
                  patient.status === "active"
                    ? "success"
                    : patient.status === "deceased"
                      ? "error"
                      : "default"
                }
                size="sm"
              >
                {STATUS_OPTIONS.find((s) => s.value === patient.status)?.label ?? patient.status}
              </Badge>
            </div>
          </div>
          <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
            {age} Jahre • geb. {patient.dateOfBirth}
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {STAMMDATEN_FIELDS.map(renderField)}
        </CardContent>
      </Card>

      {/* Notfallkontakt */}
      {patient.emergencyContact && (
        <Card>
          <CardHeader>
            <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Notfallkontakt
            </h3>
          </CardHeader>
          <CardContent className="space-y-2">
            {patient.emergencyContact.name && (
              <p className="text-body text-slate-900 dark:text-slate-50">
                <span className="text-slate-500 dark:text-slate-400 text-caption">Name: </span>
                {patient.emergencyContact.name}
              </p>
            )}
            {patient.emergencyContact.phone && (
              <p className="text-body text-slate-900 dark:text-slate-50">
                <span className="text-slate-500 dark:text-slate-400 text-caption">Telefon: </span>
                {patient.emergencyContact.phone}
              </p>
            )}
            {patient.emergencyContact.relationship && (
              <p className="text-body text-slate-900 dark:text-slate-50">
                <span className="text-slate-500 dark:text-slate-400 text-caption">Verhältnis: </span>
                {patient.emergencyContact.relationship}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Hausarzt (SGB V §37) */}
      <Card>
        <CardHeader>
          <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            Hausarzt (SGB V §37)
          </h3>
        </CardHeader>
        <CardContent className="space-y-3">
          {HAUSARZT_FIELDS.map(renderField)}
        </CardContent>
      </Card>

      {/* Rechtliche Vertretung */}
      <Card>
        <CardHeader>
          <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            Rechtliche Vertretung
          </h3>
        </CardHeader>
        <CardContent className="space-y-3">
          {VERTRETER_FIELDS.filter((f) =>
            f.key === "vertreterTyp" ||
            f.key === "rechtlicherVertreterName" ||
            f.key === "rechtlicherVertreterTelefon" ||
            hasVertreter
          ).map(renderField)}
        </CardContent>
      </Card>

      {/* Abrechnung / Versicherung */}
      <Card>
        <CardHeader>
          <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            Abrechnung / Versicherung
          </h3>
        </CardHeader>
        <CardContent className="space-y-3">
          {ABRECHNUNG_FIELDS.filter(
            (f) => f.key !== "kassengruppe" || showKassengruppe
          ).map(renderField)}
          {/* Zuzahlungsbefreiung toggle */}
          <div className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-caption font-medium text-slate-500 dark:text-slate-400">
                Zuzahlungsbefreiung
              </p>
              <p className="text-body text-slate-900 dark:text-slate-50">
                {patient.zuzahlungsbefreiung ? "Ja" : "Nein"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleBoolean("zuzahlungsbefreiung", patient.zuzahlungsbefreiung)}
              disabled={isSaving}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 ${
                patient.zuzahlungsbefreiung
                  ? "bg-primary-500"
                  : "bg-slate-300 dark:bg-slate-600"
              }`}
              aria-label="Zuzahlungsbefreiung umschalten"
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  patient.zuzahlungsbefreiung ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Identität / DSGVO */}
      <Card>
        <CardHeader>
          <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            Identität / DSGVO
          </h3>
        </CardHeader>
        <CardContent className="space-y-3">
          {DSGVO_FIELDS.map(renderField)}
        </CardContent>
      </Card>
    </div>
  );
}

function DokumenteTab({ patientId }: { patientId: string }) {
  return (
    <Card>
      <CardContent className="py-12 text-center space-y-3">
        <div className="text-4xl">📄</div>
        <p className="text-body font-medium text-slate-900 dark:text-slate-50">
          Dokumente-Verwaltung
        </p>
        <p className="text-caption text-slate-600 dark:text-slate-400">
          Dokumenten-Upload und -Verwaltung wird in der nächsten Phase implementiert.
        </p>
        <Badge variant="warning" size="sm">Phase 2</Badge>
      </CardContent>
    </Card>
  );
}

function PflegedokumentationTab({ patientId }: { patientId: string }) {
  return (
    <Card>
      <CardContent className="py-8 space-y-4">
        <div>
          <p className="text-body font-medium text-slate-900 dark:text-slate-50 mb-1">
            Pflegedokumentation öffnen
          </p>
          <p className="text-caption text-slate-600 dark:text-slate-400">
            Dokumentationseinträge, Vitalwerte und Wunddokumentation
          </p>
        </div>
        <Link href={`/doku?patientId=${patientId}`}>
          <Button fullWidth>Zur Pflegedokumentation →</Button>
        </Link>
      </CardContent>
    </Card>
  );
}

const TABS: { id: Tab; label: string }[] = [
  { id: "stammdaten", label: "Stammdaten" },
  { id: "leistungsplanung", label: "Leistungsplanung" },
  { id: "dokumente", label: "Dokumente" },
  { id: "pflegedokumentation", label: "Doku" },
];

interface Props {
  patientId: string;
  initialTab?: Tab;
}

export function PatientDetailView({ patientId, initialTab = "stammdaten" }: Props) {
  const { patient, isLoading, error, update } = usePatient(patientId);
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const router = useRouter();

  const handleUpdate = useCallback(
    async (data: Partial<PatientDetailType>) => {
      await update(data);
    },
    [update]
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <p className="text-body text-slate-600 dark:text-slate-400">Wird geladen…</p>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center space-y-3">
          <p className="text-body text-slate-600 dark:text-slate-400">
            Klient nicht gefunden
          </p>
          <Button size="sm" variant="secondary" onClick={() => router.push("/patients")}>
            Zurück zur Liste
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Tab bar */}
      <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700">
        <div className="flex overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-caption font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-primary-500 text-primary-600 dark:text-primary-400"
                  : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "stammdaten" && (
          <StammdatenTab patient={patient} onUpdate={handleUpdate} />
        )}
        {activeTab === "leistungsplanung" && (
          <LeistungsplanungOverview patientId={patientId} />
        )}
        {activeTab === "dokumente" && <DokumenteTab patientId={patientId} />}
        {activeTab === "pflegedokumentation" && (
          <PflegedokumentationTab patientId={patientId} />
        )}
      </div>
    </div>
  );
}

// Sidebar patient list (compact variant for split-panel)
function PatientSidebar({
  currentPatientId,
  onSelect,
}: {
  currentPatientId: string;
  onSelect: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const { filteredPatients, isLoading } = usePatients(search);

  return (
    <div className="flex flex-col h-full border-r border-slate-200 dark:border-slate-700">
      <div className="p-3 border-b border-slate-200 dark:border-slate-700">
        <Input
          id="sidebar-search"
          type="text"
          placeholder="Suchen…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="text-caption"
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <p className="text-caption text-slate-500 dark:text-slate-400 p-3">Lädt…</p>
        ) : (
          filteredPatients.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              className={`w-full text-left px-3 py-3 border-b border-slate-100 dark:border-slate-800 transition-colors ${
                p.id === currentPatientId
                  ? "bg-primary-50 dark:bg-primary-900/20 border-l-2 border-l-primary-500"
                  : "hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <p className="text-caption font-medium text-slate-900 dark:text-slate-50 truncate">
                {p.name}
              </p>
              {p.careLevel && (
                <p className="text-caption text-slate-500 dark:text-slate-400">{p.careLevel}</p>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export function PatientDetail({ patientId }: { patientId: string }) {
  const router = useRouter();

  const handleSidebarSelect = useCallback(
    (id: string) => {
      router.push(`/patients/${id}`);
    },
    [router]
  );

  return (
    <>
      {/* Mobile layout: header + detail */}
      <div className="lg:hidden flex flex-col h-screen">
        <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
          <Link
            href="/patients"
            className="text-primary-500 hover:text-primary-700 dark:hover:text-primary-300"
            aria-label="Zurück zur Liste"
          >
            ← Zurück
          </Link>
        </div>
        <div className="flex-1 overflow-hidden">
          <PatientDetailView patientId={patientId} />
        </div>
      </div>

      {/* Desktop layout: sidebar + detail */}
      <div className="hidden lg:flex h-screen overflow-hidden">
        <div className="w-64 xl:w-72 shrink-0 overflow-hidden">
          <PatientSidebar currentPatientId={patientId} onSelect={handleSidebarSelect} />
        </div>
        <div className="flex-1 overflow-hidden">
          <PatientDetailView patientId={patientId} />
        </div>
      </div>
    </>
  );
}
