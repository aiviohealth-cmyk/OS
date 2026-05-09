import React, { useEffect, useState } from "react";
import {
  billingClient,
  type ElnwSubmission,
  type FactoringOption,
  type PaymentTermsConfig,
} from "@/lib/api/billing";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

interface BillingDispatchViewProps {
  billingPeriodId: string;
  year: number;
  month: number;
  onComplete?: () => void;
  onCancel?: () => void;
}

type DispatchTab = "dta" | "elnw";

interface DTAJobState {
  kostentraegerIk: string;
  kostentraegerName: string;
  jobId?: string;
  status: "idle" | "queued" | "processing" | "done" | "failed";
  fileName?: string;
  dtaFileId?: string;
  errorMessage?: string;
}

const MOCK_KOSTENTRAEGER: Array<{ ik: string; name: string }> = [
  { ik: "680111111", name: "AOK Nordwest" },
  { ik: "680222222", name: "DAK-Gesundheit" },
  { ik: "680333333", name: "Techniker Krankenkasse" },
  { ik: "680444444", name: "BKK Wirtschaft & Finanzen" },
  { ik: "680555555", name: "Barmer GEK" },
  { ik: "680666666", name: "IKK Classic" },
];

// ─── Wirtschaftliche Zusammenfassung ────────────────────────────────────────

function EconomicSummary({
  periodId,
  year,
  month,
}: {
  periodId: string;
  year: number;
  month: number;
}) {
  const { data } = useQuery({
    queryKey: ["dispatch-summary", periodId],
    queryFn: () => billingClient.getDispatchSummary(periodId),
    placeholderData: {
      totalRevenueCents: 4832000,
      kostentraegerCount: 6,
      caseCount: 24,
      positionCount: 287,
      periodLabel: new Date(year, month - 1).toLocaleString("de-DE", {
        month: "long",
        year: "numeric",
      }),
      kostentraeger: [],
    },
  });

  const periodLabel =
    data?.periodLabel ??
    new Date(year, month - 1).toLocaleString("de-DE", {
      month: "long",
      year: "numeric",
    });

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
      <div className="font-semibold text-gray-900 mb-1">
        Abrechnung {periodLabel}
      </div>
      <div className="text-2xl font-bold text-gray-900 mb-3">
        {data
          ? ((data.totalRevenueCents ?? 0) / 100).toLocaleString("de-DE", {
              style: "currency",
              currency: "EUR",
            })
          : "—"}
      </div>
      <div className="grid grid-cols-3 gap-2 text-sm text-center">
        <div className="bg-white rounded p-2 border border-gray-100">
          <div className="font-bold text-gray-900">
            {data?.kostentraegerCount ?? "—"}
          </div>
          <div className="text-gray-500 text-xs">Kostenträger</div>
        </div>
        <div className="bg-white rounded p-2 border border-gray-100">
          <div className="font-bold text-gray-900">
            {data?.caseCount ?? "—"}
          </div>
          <div className="text-gray-500 text-xs">Fälle</div>
        </div>
        <div className="bg-white rounded p-2 border border-gray-100">
          <div className="font-bold text-gray-900">
            {data?.positionCount ?? "—"}
          </div>
          <div className="text-gray-500 text-xs">Positionen</div>
        </div>
      </div>
    </div>
  );
}

// ─── Zahlungsziel-Auswahl ────────────────────────────────────────────────────

function PaymentTermsSelector({
  periodId,
  terms,
  onChange,
}: {
  periodId: string;
  terms: PaymentTermsConfig;
  onChange: (t: PaymentTermsConfig) => void;
}) {
  const { data: factoringOptions } = useQuery({
    queryKey: ["factoring-options"],
    queryFn: () => billingClient.getFactoringTerms(),
    placeholderData: {
      data: [
        {
          id: "f48h",
          label: "48 Stunden",
          daysUntilPayment: 2,
          feePercent: 1.5,
        },
        { id: "f7d", label: "7 Tage", daysUntilPayment: 7, feePercent: 1.0 },
        {
          id: "f14d",
          label: "14 Tage",
          daysUntilPayment: 14,
          feePercent: 0.75,
        },
        { id: "f21d", label: "21 Tage", daysUntilPayment: 21, feePercent: 0.5 },
        {
          id: "f30d",
          label: "30 Tage",
          daysUntilPayment: 30,
          feePercent: 0.25,
        },
      ] as FactoringOption[],
    },
  });

  const options = factoringOptions?.data ?? [];
  const selectedOption = options.find((o) => o.id === terms.factoringOptionId);

  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="text-sm font-semibold text-gray-700 mb-3">
        Zahlungsziel für diese Abrechnung
      </div>

      <div className="space-y-2">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="radio"
            name="paymentMode"
            value="standard"
            checked={terms.mode === "standard"}
            onChange={() =>
              onChange({
                ...terms,
                mode: "standard",
                factoringOptionId: undefined,
              })
            }
            className="text-blue-600"
          />
          <div>
            <div className="text-sm font-medium text-gray-900">Standard</div>
            <div className="text-xs text-gray-500">
              kassenkonforme Zahlungsfrist
            </div>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="radio"
            name="paymentMode"
            value="factoring"
            checked={terms.mode === "factoring"}
            onChange={() =>
              onChange({
                ...terms,
                mode: "factoring",
                factoringOptionId: options[0]?.id,
              })
            }
            className="text-blue-600 mt-1"
          />
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900">Factoring</div>
            {terms.mode === "factoring" && (
              <select
                value={terms.factoringOptionId ?? ""}
                onChange={(e) =>
                  onChange({ ...terms, factoringOptionId: e.target.value })
                }
                className="mt-1 w-full text-sm border border-gray-300 rounded px-2 py-1 bg-white"
              >
                {options.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label} ({opt.feePercent}% Gebühr)
                  </option>
                ))}
              </select>
            )}
            {terms.mode === "factoring" && selectedOption && (
              <div className="text-xs text-blue-600 mt-1">
                Zahlung in {selectedOption.daysUntilPayment} Tag
                {selectedOption.daysUntilPayment !== 1 ? "en" : ""}
              </div>
            )}
          </div>
        </label>
      </div>

      <label className="flex items-center gap-2 mt-3 cursor-pointer">
        <input
          type="checkbox"
          checked={terms.saveAsDefault ?? false}
          onChange={(e) =>
            onChange({ ...terms, saveAsDefault: e.target.checked })
          }
          className="text-blue-600"
        />
        <span className="text-xs text-gray-600">
          Als Standard für nächste Abrechnung speichern
        </span>
      </label>
    </div>
  );
}

// ─── DTA-Versand Tab ──────────────────────────────────────────────────────────

function DTATab({
  periodId,
  year,
  month,
}: {
  periodId: string;
  year: number;
  month: number;
}) {
  const [jobStates, setJobStates] = useState<Record<string, DTAJobState>>({});
  const [allBatchJobIds, setAllBatchJobIds] = useState<Record<string, string>>(
    {},
  );

  const { data: summaryData } = useQuery({
    queryKey: ["dispatch-summary", periodId],
    queryFn: () => billingClient.getDispatchSummary(periodId),
    placeholderData: {
      totalRevenueCents: 4832000,
      kostentraegerCount: 6,
      caseCount: 24,
      positionCount: 287,
      periodLabel: "",
      kostentraeger: MOCK_KOSTENTRAEGER,
    },
  });

  const kostentraegerList = summaryData?.kostentraeger ?? MOCK_KOSTENTRAEGER;

  const hasBatchJobs = Object.keys(allBatchJobIds).length > 0;
  const allTerminal =
    hasBatchJobs &&
    Object.values(jobStates).every(
      (j) => j.status === "done" || j.status === "failed",
    );

  const { data: polledResults } = useQuery({
    queryKey: ["dta-batch-jobs", periodId],
    queryFn: () =>
      Promise.all(
        Object.values(allBatchJobIds).map((jobId) =>
          billingClient.getDTABatchJob(jobId),
        ),
      ),
    enabled: hasBatchJobs && !allTerminal,
    refetchInterval: hasBatchJobs && !allTerminal ? 2000 : false,
  });

  useEffect(() => {
    if (!polledResults) return;
    setJobStates((prev) => {
      const next = { ...prev };
      for (const job of polledResults) {
        const existing = next[job.kostentraegerIk];
        if (!existing) continue;
        next[job.kostentraegerIk] = {
          ...existing,
          status: job.status,
          jobId: job.jobId,
          fileName: job.fileName ?? existing.fileName,
          dtaFileId: job.dtaFileId ?? existing.dtaFileId,
          errorMessage: job.errorMessage ?? existing.errorMessage,
        };
      }
      return next;
    });
  }, [polledResults]);

  const batchExportMutation = useMutation({
    mutationFn: () => billingClient.batchExportDTA(periodId),
    onSuccess: (result) => {
      const initial: Record<string, DTAJobState> = {};
      for (const kt of kostentraegerList) {
        initial[kt.ik] = {
          kostentraegerIk: kt.ik,
          kostentraegerName: kt.name,
          status: "idle",
        };
      }
      const newJobIds: Record<string, string> = {};
      for (const job of result.jobs) {
        newJobIds[job.kostentraegerIk] = job.jobId;
        const kt = kostentraegerList.find((k) => k.ik === job.kostentraegerIk);
        initial[job.kostentraegerIk] = {
          kostentraegerIk: job.kostentraegerIk,
          kostentraegerName: kt?.name ?? job.kostentraegerIk,
          status: "queued",
          jobId: job.jobId,
        };
      }
      setAllBatchJobIds(newJobIds);
      setJobStates(initial);
    },
  });

  const handleBatchExport = () => batchExportMutation.mutate();

  const displayItems: DTAJobState[] = kostentraegerList.map(
    (kt) =>
      jobStates[kt.ik] ?? {
        kostentraegerIk: kt.ik,
        kostentraegerName: kt.name,
        status: "idle" as const,
      },
  );

  const allDone =
    displayItems.length > 0 && displayItems.every((j) => j.status === "done");
  const anyProcessing =
    batchExportMutation.isPending ||
    displayItems.some(
      (j) => j.status === "queued" || j.status === "processing",
    );

  const handleDownload = async (job: DTAJobState) => {
    if (!job.dtaFileId) return;
    const blob = await billingClient.downloadDTAFile(job.dtaFileId);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = job.fileName ?? `DTA_${job.kostentraegerIk}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status: DTAJobState["status"]) => {
    const map: Record<DTAJobState["status"], { label: string; cls: string }> = {
      idle: { label: "Ausstehend", cls: "bg-gray-100 text-gray-600" },
      queued: { label: "Warteschlange", cls: "bg-amber-100 text-amber-700" },
      processing: {
        label: "Wird generiert…",
        cls: "bg-blue-100 text-blue-700",
      },
      done: { label: "Fertig", cls: "bg-green-100 text-green-700" },
      failed: { label: "Fehler", cls: "bg-red-100 text-red-700" },
    };
    const s = map[status];
    return (
      <span className={`px-2 py-0.5 rounded text-xs font-medium ${s.cls}`}>
        {s.label}
      </span>
    );
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-600">
          DTA §302 — Batch-Versand aller Kostenträger
        </p>
        <button
          type="button"
          onClick={handleBatchExport}
          disabled={anyProcessing || allDone}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 font-medium"
        >
          {batchExportMutation.isPending ? "Startet…" : "Alle exportieren"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        {displayItems.map((job) => (
          <div
            key={job.kostentraegerIk}
            className="flex items-center justify-between p-3 border border-gray-200 rounded-lg bg-white"
          >
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-gray-900 truncate">
                {job.kostentraegerName}
              </div>
              <div className="text-xs text-gray-500">
                IK: {job.kostentraegerIk}
              </div>
              {job.status === "done" && job.fileName && (
                <div className="text-xs text-green-600 mt-0.5 truncate">
                  {job.fileName}
                </div>
              )}
              {job.status === "failed" && job.errorMessage && (
                <div className="text-xs text-red-600 mt-0.5">
                  {job.errorMessage}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 ml-2 shrink-0">
              {statusBadge(job.status)}
              {job.status === "done" && (
                <button
                  type="button"
                  onClick={() => handleDownload(job)}
                  className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                >
                  ↓ DL
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {allDone && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-800 font-medium text-center">
          Alle DTA-Dateien erstellt — Versand an Kassen möglich
        </div>
      )}
    </div>
  );
}

// ─── eLNW-Tab ────────────────────────────────────────────────────────────────

function ElnwStatusBadge({ status }: { status: ElnwSubmission["status"] }) {
  const map: Record<ElnwSubmission["status"], { label: string; cls: string }> =
    {
      pending: { label: "Ausstehend", cls: "bg-gray-100 text-gray-600" },
      submitted: { label: "Eingereicht", cls: "bg-blue-100 text-blue-700" },
      confirmed: { label: "Bestätigt", cls: "bg-green-100 text-green-700" },
      rejected: { label: "Abgelehnt", cls: "bg-red-100 text-red-700" },
    };
  const s = map[status];
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${s.cls}`}>
      {s.label}
    </span>
  );
}

function ElnwTab({ periodId }: { periodId: string }) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["elnw-submissions", periodId],
    queryFn: () => billingClient.getElnwSubmissions(periodId),
    placeholderData: {
      data: MOCK_KOSTENTRAEGER.map((kt, i) => ({
        id: `elnw-${kt.ik}`,
        periodId,
        kostentraegerIk: kt.ik,
        kostentraegerName: kt.name,
        status: (
          [
            "pending",
            "submitted",
            "confirmed",
            "pending",
            "rejected",
            "pending",
          ] as const
        )[i % 6],
        submittedAt:
          i > 0 ? new Date(Date.now() - i * 3600000).toISOString() : undefined,
        referenceId: i > 0 ? `REF-${kt.ik}-001` : undefined,
        errorMessage: i === 4 ? "Ungültige IK-Nummer" : undefined,
      })) as ElnwSubmission[],
    },
  });

  const submissions = data?.data ?? [];
  const pendingCount = submissions.filter((s) => s.status === "pending").length;

  const submitMutation = useMutation({
    mutationFn: (ik?: string) => billingClient.submitElnw(periodId, ik),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["elnw-submissions", periodId],
      });
    },
  });

  const handleSubmitAll = () => submitMutation.mutate(undefined);
  const handleSubmitSingle = (ik: string) => submitMutation.mutate(ik);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-gray-600">
          eLNW §105 SGB XI
          {pendingCount > 0 && (
            <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-700 text-xs rounded">
              {pendingCount} ausstehend
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={handleSubmitAll}
          disabled={submitMutation.isPending || pendingCount === 0}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 font-medium"
        >
          {submitMutation.isPending ? "Wird eingereicht…" : "Alle einreichen"}
        </button>
      </div>

      {isLoading && (
        <div className="text-center text-gray-500 py-4 text-sm">Laden…</div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2">
        {submissions.map((sub) => (
          <div
            key={sub.id}
            className="p-3 border border-gray-200 rounded-lg bg-white"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-gray-900 truncate">
                  {sub.kostentraegerName}
                </div>
                <div className="text-xs text-gray-500">
                  IK: {sub.kostentraegerIk}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ElnwStatusBadge status={sub.status} />
                {sub.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => handleSubmitSingle(sub.kostentraegerIk)}
                    disabled={submitMutation.isPending}
                    className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50"
                  >
                    Einreichen
                  </button>
                )}
              </div>
            </div>

            {(sub.submittedAt || sub.referenceId || sub.errorMessage) && (
              <div className="mt-2 space-y-0.5">
                {sub.submittedAt && (
                  <div className="text-xs text-gray-500">
                    Eingereicht:{" "}
                    {new Date(sub.submittedAt).toLocaleString("de-DE", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                )}
                {sub.referenceId && (
                  <div className="text-xs text-gray-500">
                    Ref: {sub.referenceId}
                  </div>
                )}
                {sub.errorMessage && (
                  <div className="text-xs text-red-600">{sub.errorMessage}</div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function BillingDispatchView({
  billingPeriodId,
  year,
  month,
  onComplete,
  onCancel,
}: BillingDispatchViewProps) {
  const [activeTab, setActiveTab] = useState<DispatchTab>("dta");
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermsConfig>({
    mode: "standard",
  });

  const saveTermsMutation = useMutation({
    mutationFn: () =>
      billingClient.setPaymentTerms(billingPeriodId, paymentTerms),
  });

  const handleComplete = async () => {
    await saveTermsMutation.mutateAsync();
    onComplete?.();
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">
          Abrechnung Versenden
        </h2>
        <button
          type="button"
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          aria-label="Schließen"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Section 1: Economic Summary */}
        <EconomicSummary periodId={billingPeriodId} year={year} month={month} />

        {/* Section 2: Payment Terms */}
        <PaymentTermsSelector
          periodId={billingPeriodId}
          terms={paymentTerms}
          onChange={setPaymentTerms}
        />

        {/* Section 3: Dispatch Tabs */}
        <div className="border border-gray-200 rounded-lg overflow-hidden">
          {/* Tab Headers */}
          <div className="flex border-b border-gray-200">
            <button
              type="button"
              onClick={() => setActiveTab("dta")}
              className={`flex-1 px-4 py-2.5 text-sm font-medium transition ${
                activeTab === "dta"
                  ? "bg-white text-blue-600 border-b-2 border-blue-600"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              DTA-Versand
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("elnw")}
              className={`flex-1 px-4 py-2.5 text-sm font-medium transition ${
                activeTab === "elnw"
                  ? "bg-white text-blue-600 border-b-2 border-blue-600"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              eLNW-Versand
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-4 min-h-64">
            {activeTab === "dta" ? (
              <DTATab periodId={billingPeriodId} year={year} month={month} />
            ) : (
              <ElnwTab periodId={billingPeriodId} />
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2.5 bg-gray-200 text-gray-800 font-medium rounded hover:bg-gray-300"
        >
          Abbrechen
        </button>
        <button
          type="button"
          onClick={handleComplete}
          disabled={saveTermsMutation.isPending}
          className="flex-1 px-4 py-2.5 bg-blue-600 text-white font-medium rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {saveTermsMutation.isPending ? "Speichert…" : "Abschließen"}
        </button>
      </div>
    </div>
  );
}
