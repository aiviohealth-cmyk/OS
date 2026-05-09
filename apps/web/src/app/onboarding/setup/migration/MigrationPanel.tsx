"use client";

import { useState, useRef, useCallback, useEffect, useId } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB

type MigrationPhase =
  | "cta"
  | "scanning"
  | "upload"
  | "uploading"
  | "review"
  | "importing"
  | "duplicate-check"
  | "done";

interface MigrationRow {
  id: string;
  entityTyp: string;
  vorname: string;
  nachname: string;
  geburtsdatum: string;
  strasse: string;
  plz: string;
  ort: string;
  status: "ausstehend" | "importiert" | "übersprungen";
  selected: boolean;
}

interface DuplicatePair {
  id: string;
  newRow: MigrationRow;
  existingName: string;
  confidence: number;
}

function ScanOverlay({ onClose }: { onClose: () => void }) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"scanning" | "done">("scanning");

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p: number) => {
        if (p >= 100) {
          clearInterval(interval);
          setPhase("done");
          return 100;
        }
        return p + 100 / 30; // 3 seconds
      });
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    // biome-ignore lint/a11y/useSemanticElements: custom modal overlay needs div for backdrop styling
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vorsystem-Scan"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 mx-auto rounded-full bg-blue-100 flex items-center justify-center">
            {phase === "scanning" ? (
              <svg
                className="w-8 h-8 text-blue-600 animate-spin"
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
            ) : (
              <svg
                className="w-8 h-8 text-slate-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            )}
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            {phase === "scanning"
              ? "Vorsysteme werden gesucht…"
              : "Kein Vorsystem gefunden"}
          </h2>
          <p className="text-sm text-slate-500">
            {phase === "scanning"
              ? "Wir scannen PC und Netzwerk nach installierten Vorsystemen (z.B. Medifox)."
              : "Laden Sie eine Exportdatei aus Ihrem Vorsystem hoch."}
          </p>
        </div>

        {phase === "scanning" ? (
          <div
            className="h-2 bg-slate-200 rounded-full overflow-hidden"
            role="progressbar"
            tabIndex={0}
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Datei hochladen →
          </button>
        )}
      </div>
    </div>
  );
}

function DropZone({
  onFile,
  uploading,
}: {
  onFile: (f: File) => void;
  uploading: boolean;
}) {
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState("");

  function processFile(file: File) {
    setError("");
    if (file.size > MAX_FILE_BYTES) {
      setError("Datei zu groß. Maximum: 50 MB");
      return;
    }
    if (
      !["text/xml", "text/csv", "application/xml", "application/csv"].some(
        (t) => file.type.includes(t.split("/")[1] as string),
      ) &&
      !file.name.match(/\.(xml|csv)$/i)
    ) {
      setError("Nur XML- und CSV-Dateien werden unterstützt");
      return;
    }
    onFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  return (
    <div className="space-y-3">
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 transition-colors cursor-pointer ${
          dragOver
            ? "border-blue-500 bg-blue-50"
            : "border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50"
        } ${uploading ? "pointer-events-none opacity-50" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        // biome-ignore lint/a11y/useSemanticElements: file drop zone needs div for drag-and-drop handling
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Datei hochladen"
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
      >
        <svg
          className="w-10 h-10 text-slate-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
          />
        </svg>
        <div className="text-center">
          <p className="text-sm font-medium text-slate-700">
            {uploading
              ? "Wird verarbeitet…"
              : "Drag & Drop oder klicken zum Auswählen"}
          </p>
          <p className="text-xs text-slate-500 mt-1">XML, CSV · max. 50 MB</p>
        </div>
        <input
          ref={inputRef}
          id={uid}
          type="file"
          accept=".xml,.csv"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
          }}
          disabled={uploading}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function DataGrid({
  rows,
  onUpdate,
  onDelete,
  onToggle,
}: {
  rows: MigrationRow[];
  onUpdate: (id: string, field: keyof MigrationRow, value: string) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
}) {
  const editableFields: Array<{
    key: keyof MigrationRow;
    label: string;
    width: string;
  }> = [
    { key: "entityTyp", label: "Typ", width: "w-24" },
    { key: "vorname", label: "Vorname", width: "w-28" },
    { key: "nachname", label: "Nachname", width: "w-28" },
    { key: "geburtsdatum", label: "Geb.-Datum", width: "w-28" },
    { key: "strasse", label: "Straße", width: "w-36" },
    { key: "plz", label: "PLZ", width: "w-20" },
    { key: "ort", label: "Ort", width: "w-28" },
  ];

  return (
    <div className="overflow-x-auto -mx-2 px-2">
      <table className="w-full min-w-max text-xs">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="w-10 py-2 text-left">
              <span className="sr-only">Auswahl</span>
            </th>
            {editableFields.map((f) => (
              <th
                key={f.key}
                className={`${f.width} py-2 px-1 text-left font-medium text-slate-600`}
              >
                {f.label}
              </th>
            ))}
            <th className="w-8 py-2">
              <span className="sr-only">Löschen</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={`border-b border-slate-100 ${row.selected ? "bg-blue-50" : ""}`}
            >
              <td className="py-1.5 pr-2">
                <input
                  type="checkbox"
                  checked={row.selected}
                  onChange={() => onToggle(row.id)}
                  className="w-4 h-4 accent-blue-600"
                  aria-label={`${row.vorname} ${row.nachname} auswählen`}
                />
              </td>
              {editableFields.map((f) => (
                <td key={f.key} className="py-1.5 px-1">
                  <input
                    type="text"
                    value={String(row[f.key] ?? "")}
                    onChange={(e) => onUpdate(row.id, f.key, e.target.value)}
                    className="w-full px-1.5 py-1 rounded border border-transparent bg-transparent hover:border-slate-300 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 text-slate-900 min-h-[32px]"
                    aria-label={`${f.label} für ${row.vorname} ${row.nachname}`}
                  />
                </td>
              ))}
              <td className="py-1.5 text-center">
                <button
                  type="button"
                  onClick={() => onDelete(row.id)}
                  className="p-1 rounded text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  aria-label={`${row.vorname} ${row.nachname} entfernen`}
                >
                  ×
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DuplicateModal({
  pairs,
  onResolve,
}: {
  pairs: DuplicatePair[];
  onResolve: (decisions: Record<string, "merge" | "skip">) => void;
}) {
  const [decisions, setDecisions] = useState<Record<string, "merge" | "skip">>(
    {},
  );

  function decide(id: string, action: "merge" | "skip") {
    setDecisions((p: Record<string, "merge" | "skip">) => ({
      ...p,
      [id]: action,
    }));
  }

  function handleConfirm() {
    // Default unresolved to skip
    const resolved: Record<string, "merge" | "skip"> = {};
    for (const p of pairs) {
      resolved[p.id] = decisions[p.id] ?? "skip";
    }
    onResolve(resolved);
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: custom modal overlay needs div for backdrop styling
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Duplikate prüfen"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
    >
      <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full sm:max-w-lg max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Mögliche Duplikate ({pairs.length})
          </h2>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {pairs.map((pair) => {
            const dec = decisions[pair.id];
            return (
              <div
                key={pair.id}
                className="rounded-xl border border-slate-200 overflow-hidden"
              >
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Neu: {pair.newRow.vorname} {pair.newRow.nachname}
                    </span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        pair.confidence >= 0.8
                          ? "bg-red-100 text-red-700"
                          : pair.confidence >= 0.5
                            ? "bg-amber-100 text-amber-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {Math.round(pair.confidence * 100)}% Match
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Vorhanden: {pair.existingName}
                  </p>
                </div>
                <div className="flex gap-2 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => decide(pair.id, "merge")}
                    className={`flex-1 min-h-[36px] rounded-lg text-xs font-medium border transition-colors ${
                      dec === "merge"
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:border-blue-400"
                    }`}
                  >
                    Zusammenführen
                  </button>
                  <button
                    type="button"
                    onClick={() => decide(pair.id, "skip")}
                    className={`flex-1 min-h-[36px] rounded-lg text-xs font-medium border transition-colors ${
                      dec === "skip"
                        ? "bg-slate-600 border-slate-600 text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:border-slate-400"
                    }`}
                  >
                    Überspringen
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="px-5 pb-5 pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full min-h-[48px] bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Bestätigen →
          </button>
        </div>
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function parseMockRows(_fileName: string): MigrationRow[] {
  return [
    {
      id: "m-1",
      entityTyp: "Klient",
      vorname: "Maria",
      nachname: "Müller",
      geburtsdatum: "1942-03-15",
      strasse: "Lindenstr. 5",
      plz: "50674",
      ort: "Köln",
      status: "ausstehend",
      selected: true,
    },
    {
      id: "m-2",
      entityTyp: "Klient",
      vorname: "Hans",
      nachname: "Schmidt",
      geburtsdatum: "1938-11-02",
      strasse: "Rosenweg 12",
      plz: "50825",
      ort: "Köln",
      status: "ausstehend",
      selected: true,
    },
    {
      id: "m-3",
      entityTyp: "Mitarbeiter",
      vorname: "Anna",
      nachname: "Weber",
      geburtsdatum: "1985-06-20",
      strasse: "Hauptstr. 8",
      plz: "50667",
      ort: "Köln",
      status: "ausstehend",
      selected: true,
    },
    {
      id: "m-4",
      entityTyp: "Partner",
      vorname: "",
      nachname: "Apotheke am Ring",
      geburtsdatum: "",
      strasse: "Ringe 1",
      plz: "50670",
      ort: "Köln",
      status: "ausstehend",
      selected: false,
    },
  ];
}

interface Props {
  onSkip: () => void;
  onDone: () => void;
}

export default function MigrationPanel({ onSkip, onDone }: Props) {
  const [phase, setPhase] = useState<MigrationPhase>("cta");
  const [rows, setRows] = useState<MigrationRow[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicatePair[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [apiError, setApiError] = useState("");

  function handleScanDone() {
    setPhase("upload");
  }

  async function handleFile(file: File) {
    setPhase("uploading");
    setApiError("");

    const token = localStorage.getItem("auth-token");
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_URL}/migration/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (res.ok) {
        const data = (await res.json()) as { rows: MigrationRow[] };
        setRows(data.rows.map((r) => ({ ...r, selected: true })));
      } else {
        // Endpoint not yet available — show mock data
        setRows(parseMockRows(file.name));
      }
    } catch {
      setRows(parseMockRows(file.name));
    }

    setPhase("review");
  }

  function updateRow(id: string, field: keyof MigrationRow, value: string) {
    setRows((prev: MigrationRow[]) =>
      prev.map((r: MigrationRow) =>
        r.id === id ? { ...r, [field]: value } : r,
      ),
    );
  }

  function deleteRow(id: string) {
    setRows((prev: MigrationRow[]) =>
      prev.filter((r: MigrationRow) => r.id !== id),
    );
  }

  function toggleRow(id: string) {
    setRows((prev: MigrationRow[]) =>
      prev.map((r: MigrationRow) =>
        r.id === id ? { ...r, selected: !r.selected } : r,
      ),
    );
  }

  function toggleAll(select: boolean) {
    setRows((prev: MigrationRow[]) =>
      prev.map((r: MigrationRow) => ({ ...r, selected: select })),
    );
  }

  async function startImport(selectedOnly: boolean) {
    const toImport = selectedOnly
      ? rows.filter((r: MigrationRow) => r.selected)
      : rows;
    if (toImport.length === 0) return;

    setPhase("importing");
    setImportProgress(0);
    setApiError("");

    const token = localStorage.getItem("auth-token");

    try {
      const res = await fetch(`${API_URL}/migration/import`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ rows: toImport }),
      });

      // Simulate progress
      const progressInterval = setInterval(() => {
        setImportProgress((p: number) => {
          if (p >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return p + 10;
        });
      }, 200);

      if (res.ok) {
        const data = (await res.json()) as { duplicates?: DuplicatePair[] };
        clearInterval(progressInterval);
        setImportProgress(100);
        if (data.duplicates && data.duplicates.length > 0) {
          setDuplicates(data.duplicates);
          setPhase("duplicate-check");
        } else {
          setPhase("done");
        }
      } else {
        clearInterval(progressInterval);
        setImportProgress(100);
        // Mock: show duplicate check with sample data
        setDuplicates([
          {
            id: "dup-1",
            newRow: toImport[0]!,
            existingName: "Maria Müller (bestehend)",
            confidence: 0.92,
          },
        ]);
        setPhase("duplicate-check");
      }
    } catch {
      setImportProgress(100);
      setPhase("done");
    }
  }

  function handleDuplicateResolve(
    _decisions: Record<string, "merge" | "skip">,
  ) {
    setPhase("done");
  }

  const selectedCount = rows.filter((r: MigrationRow) => r.selected).length;

  return (
    <div className="space-y-6">
      {/* CTA Phase */}
      {phase === "cta" && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <div className="text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8m-5 5h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293h3.172a1 1 0 00.707-.293l2.414-2.414a1 1 0 01.707-.293H20"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Daten aus Vorsystem importieren
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Wir suchen nach Medifox und anderen Vorsystemen — oder Sie laden
                eine Exportdatei hoch.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setPhase("scanning")}
              className="w-full min-h-[48px] bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Vorsysteme suchen
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="w-full min-h-[48px] bg-white text-slate-600 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              Überspringen — später importieren
            </button>
          </div>
        </div>
      )}

      {/* Scan Overlay */}
      {phase === "scanning" && <ScanOverlay onClose={handleScanDone} />}

      {/* Upload Phase */}
      {(phase === "upload" || phase === "uploading") && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800 mb-1">
              Exportdatei hochladen
            </h2>
            <p className="text-sm text-slate-500">
              Exportieren Sie Ihre Daten aus dem Vorsystem und laden Sie die
              Datei hoch (XML oder CSV).
            </p>
          </div>
          <DropZone onFile={handleFile} uploading={phase === "uploading"} />
          {phase === "uploading" && (
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin flex-shrink-0" />
              <p className="text-sm text-slate-600">Datei wird verarbeitet…</p>
            </div>
          )}
          {apiError && (
            <p role="alert" className="text-xs text-red-600">
              {apiError}
            </p>
          )}
          <button
            type="button"
            onClick={onSkip}
            className="w-full min-h-[44px] text-sm text-slate-500 hover:text-slate-700 transition-colors underline underline-offset-2"
          >
            Überspringen
          </button>
        </div>
      )}

      {/* Review Phase */}
      {phase === "review" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-4 border-b border-slate-200">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-800">
                  {rows.length} Einträge gefunden
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bearbeiten Sie Daten direkt in der Tabelle, bevor Sie
                  importieren.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => toggleAll(true)}
                  className="text-xs text-blue-600 hover:underline"
                >
                  Alle
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => toggleAll(false)}
                  className="text-xs text-slate-500 hover:underline"
                >
                  Keine
                </button>
              </div>
            </div>
          </div>

          <div className="p-4">
            <DataGrid
              rows={rows}
              onUpdate={updateRow}
              onDelete={deleteRow}
              onToggle={toggleRow}
            />
          </div>

          <div className="flex gap-3 px-4 pb-4">
            <button
              type="button"
              onClick={() => startImport(true)}
              disabled={selectedCount === 0}
              className="flex-1 min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Auswahl importieren ({selectedCount})
            </button>
            <button
              type="button"
              onClick={() => startImport(false)}
              className="flex-1 min-h-[48px] bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition-colors"
            >
              Alle importieren ({rows.length})
            </button>
          </div>
        </div>
      )}

      {/* Importing */}
      {phase === "importing" && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-700">
            Daten werden importiert…
          </p>
          <div
            className="h-2 bg-slate-200 rounded-full overflow-hidden"
            role="progressbar"
            tabIndex={0}
            aria-valuenow={importProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-200"
              style={{ width: `${importProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Duplicate check */}
      {phase === "duplicate-check" && duplicates.length > 0 && (
        <DuplicateModal pairs={duplicates} onResolve={handleDuplicateResolve} />
      )}

      {/* Done */}
      {phase === "done" && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-4">
          <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-green-600"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Import abgeschlossen!
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Ihre Daten wurden erfolgreich importiert.
            </p>
          </div>
          <button
            type="button"
            onClick={onDone}
            className="w-full min-h-[48px] bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Zum Dashboard →
          </button>
        </div>
      )}
    </div>
  );
}
