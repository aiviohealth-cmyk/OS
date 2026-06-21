"use client";

import { useStaff } from "@/hooks/useStaff";
import { type EmployeeDocument, dienstplanungApi } from "@/lib/api/dienstplanung";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

type AdminSection = "settings" | "dokumente" | "pin";

export function AdminSelfServiceTab() {
  const [section, setSection] = useState<AdminSection>("settings");

  const tabs: { key: AdminSection; label: string }[] = [
    { key: "settings", label: "Einstellungen" },
    { key: "pin", label: "PIN verwalten" },
    { key: "dokumente", label: "Dokumentenverwaltung" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex gap-2 flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setSection(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              section === t.key
                ? "bg-brand-mist text-brand-ink dark:text-gray-100 ring-1 ring-brand-ink/15"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {section === "settings" && <SelfServiceSettingsSection />}
      {section === "pin" && <PinManagementSection />}
      {section === "dokumente" && <AdminDokumenteSection />}
    </div>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────

function SelfServiceSettingsSection() {
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ["self-service-settings"],
    queryFn: () => dienstplanungApi.getSettings(),
  });

  const updateMutation = useMutation({
    mutationFn: (updates: { selfServiceEnabled?: boolean; availabilityFeatureEnabled?: boolean }) =>
      dienstplanungApi.updateSettings(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["self-service-settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  if (isLoading) {
    return <div className="text-center py-6 text-gray-400">Wird geladen…</div>;
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow p-6 space-y-6 max-w-lg">
      <h3 className="text-base font-semibold text-gray-900">Self-Service Einstellungen</h3>

      {saved && (
        <div className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2 border border-green-200">
          ✓ Gespeichert
        </div>
      )}

      <ToggleRow
        label="Self-Service aktivieren"
        description="Mitarbeiter können sich über PIN anmelden und ihre Daten einsehen."
        checked={settings?.selfServiceEnabled ?? false}
        onChange={(val) => updateMutation.mutate({ selfServiceEnabled: val })}
        disabled={updateMutation.isPending}
      />

      <ToggleRow
        label="Verfügbarkeiten aktivieren"
        description="Mitarbeiter können Verfügbarkeiten und Wünsche eintragen."
        checked={settings?.availabilityFeatureEnabled ?? false}
        onChange={(val) => updateMutation.mutate({ availabilityFeatureEnabled: val })}
        disabled={updateMutation.isPending || !settings?.selfServiceEnabled}
      />
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-medium text-gray-900">{label}</div>
        <div className="text-xs text-gray-500 mt-0.5">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed ${
          checked ? "bg-primary-600" : "bg-gray-200"
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

// ─── PIN Verwaltung ────────────────────────────────────────────────────────────

function PinManagementSection() {
  const { staff: staffMembers } = useStaff();
  const [staffId, setStaffId] = useState("");
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const setPinMutation = useMutation({
    mutationFn: () => dienstplanungApi.setPin(staffId, pin),
    onSuccess: () => {
      setResult({ type: "success", msg: "PIN erfolgreich gesetzt." });
      setPin("");
      setTimeout(() => setResult(null), 3000);
    },
    onError: (err: Error) => setResult({ type: "error", msg: err.message }),
  });

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow p-6 space-y-4 max-w-lg">
      <h3 className="text-base font-semibold text-gray-900">PIN für Mitarbeiter setzen</h3>

      {result && (
        <div
          className={`text-sm rounded-lg px-3 py-2 border ${
            result.type === "success"
              ? "text-green-700 bg-green-50 border-green-200"
              : "text-red-700 bg-red-50 border-red-200"
          }`}
        >
          {result.msg}
        </div>
      )}

      <div className="space-y-3">
        <label className="block">
          <span className="text-sm font-medium text-gray-700">Mitarbeiter</span>
          <select
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Mitarbeiter wählen…</option>
            {staffMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">Neue PIN (4–8 Stellen)</span>
          <input
            type="password"
            inputMode="numeric"
            maxLength={8}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Neue PIN"
          />
        </label>

        <button
          type="button"
          onClick={() => setPinMutation.mutate()}
          disabled={!staffId || pin.length < 4 || setPinMutation.isPending}
          className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {setPinMutation.isPending ? "Wird gesetzt…" : "PIN setzen"}
        </button>
      </div>
    </div>
  );
}

// ─── Admin Dokumente ───────────────────────────────────────────────────────────

const DOC_TYPES = [
  { value: "arbeitsvertrag", label: "Arbeitsvertrag" },
  { value: "lohnabrechnung", label: "Lohnabrechnung" },
  { value: "bescheinigung", label: "Bescheinigung" },
  { value: "other", label: "Sonstige" },
] as const;

function AdminDokumenteSection() {
  const { staff: staffMembers } = useStaff();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [filterStaffId, setFilterStaffId] = useState("");
  const [filterDocType, setFilterDocType] = useState("");

  const [uploadStaffId, setUploadStaffId] = useState("");
  const [uploadDocType, setUploadDocType] = useState("arbeitsvertrag");
  const [uploadYear, setUploadYear] = useState(String(new Date().getFullYear()));
  const [uploadMonth, setUploadMonth] = useState(String(new Date().getMonth() + 1));
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["admin-employee-documents", filterStaffId, filterDocType],
    queryFn: () =>
      dienstplanungApi.getEmployeeDocuments(filterStaffId || "", filterDocType || undefined),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dienstplanungApi.deleteDocument(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-employee-documents"] }),
  });

  async function handleUpload() {
    const file = fileRef.current?.files?.[0];
    if (!file || !uploadStaffId) return;
    setUploading(true);
    setUploadMsg(null);
    try {
      await dienstplanungApi.uploadDocument(
        uploadStaffId,
        uploadDocType,
        file.name,
        file,
        uploadYear ? Number(uploadYear) : undefined,
        uploadMonth ? Number(uploadMonth) : undefined
      );
      setUploadMsg({
        type: "success",
        text: "Dokument erfolgreich hochgeladen.",
      });
      if (fileRef.current) fileRef.current.value = "";
      queryClient.invalidateQueries({ queryKey: ["admin-employee-documents"] });
    } catch (err) {
      setUploadMsg({ type: "error", text: (err as Error).message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Form */}
      <div className="bg-white rounded-xl border border-gray-100 shadow p-6 space-y-4">
        <h3 className="text-base font-semibold text-gray-900">Dokument hochladen</h3>

        {uploadMsg && (
          <div
            className={`text-sm rounded-lg px-3 py-2 border ${
              uploadMsg.type === "success"
                ? "text-green-700 bg-green-50 border-green-200"
                : "text-red-700 bg-red-50 border-red-200"
            }`}
          >
            {uploadMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm font-medium text-gray-700">Mitarbeiter</span>
            <select
              value={uploadStaffId}
              onChange={(e) => setUploadStaffId(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Wählen…</option>
              {staffMembers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Dokumententyp</span>
            <select
              value={uploadDocType}
              onChange={(e) => setUploadDocType(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Jahr (optional)</span>
            <input
              type="number"
              value={uploadYear}
              onChange={(e) => setUploadYear(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              min={2000}
              max={2100}
            />
          </label>

          <label className="block">
            <span className="text-sm font-medium text-gray-700">Monat (optional)</span>
            <select
              value={uploadMonth}
              onChange={(e) => setUploadMonth(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">—</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                <option key={m} value={m}>
                  {new Date(0, m - 1).toLocaleString("de-DE", {
                    month: "long",
                  })}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-gray-700">Datei</span>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.doc,.docx,.png,.jpg"
            className="mt-1 block text-sm text-gray-600 file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
          />
        </label>

        <button
          type="button"
          onClick={handleUpload}
          disabled={!uploadStaffId || uploading}
          className="px-4 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? "Wird hochgeladen…" : "Hochladen"}
        </button>
      </div>

      {/* Document List */}
      <div className="bg-white rounded-xl border border-gray-100 shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3 flex-wrap">
          <h3 className="text-base font-semibold text-gray-900 flex-1">Alle Dokumente</h3>
          <select
            value={filterStaffId}
            onChange={(e) => setFilterStaffId(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Alle Mitarbeiter</option>
            {staffMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={filterDocType}
            onChange={(e) => setFilterDocType(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">Alle Typen</option>
            {DOC_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Wird geladen…</div>
        ) : docs.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Keine Dokumente gefunden.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-gray-500 text-xs uppercase tracking-wide">
                  <th className="px-4 py-3 font-medium">Dateiname</th>
                  <th className="px-4 py-3 font-medium">Typ</th>
                  <th className="px-4 py-3 font-medium">Zeitraum</th>
                  <th className="px-4 py-3 font-medium">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {docs.map((doc) => (
                  <DocRow
                    key={doc.id}
                    doc={doc}
                    staffName={staffMembers.find((s) => s.id === doc.staffId)?.name ?? doc.staffId}
                    onDelete={() => deleteMutation.mutate(doc.id)}
                    deleting={deleteMutation.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function DocRow({
  doc,
  staffName,
  onDelete,
  deleting,
}: {
  doc: EmployeeDocument;
  staffName: string;
  onDelete: () => void;
  deleting: boolean;
}) {
  const label = DOC_TYPES.find((t) => t.value === doc.docType)?.label ?? doc.docType;
  const period = doc.year
    ? doc.month
      ? `${String(doc.month).padStart(2, "0")}/${doc.year}`
      : String(doc.year)
    : "—";

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3">
        <div className="font-medium text-gray-900">{doc.fileName}</div>
        <div className="text-xs text-gray-500">{staffName}</div>
      </td>
      <td className="px-4 py-3 text-gray-600">{label}</td>
      <td className="px-4 py-3 text-gray-600">{period}</td>
      <td className="px-4 py-3">
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="text-red-500 hover:text-red-700 text-sm font-medium disabled:opacity-50"
        >
          Löschen
        </button>
      </td>
    </tr>
  );
}
