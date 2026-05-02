"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { PflegevertragStatusBadge } from "./PflegevertragStatusBadge";
import { SignatureCapture } from "./SignatureCapture";
import { SignatureCard } from "./SignatureCard";
import { getContract, signContract, generateTours, getContractPdfUrl } from "@/lib/api/kv";
import type { PflegevertragFull, SignerRole } from "@/lib/api/kv";
import { VertragAnnexSection } from "./VertragAnnexSection";
import { EinwilligungsAuditTrail } from "./EinwilligungsAuditTrail";

interface PflegevertragDetailViewProps {
  id: string;
}

export const PflegevertragDetailView: React.FC<PflegevertragDetailViewProps> = ({ id }) => {
  const router = useRouter();
  const [contract, setContract] = useState<PflegevertragFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSignature, setShowSignature] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [signerRole, setSignerRole] = useState<SignerRole>("patient");
  const [actionLoading, setActionLoading] = useState(false);
  const [annexRefreshKey, setAnnexRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getContract(id);
      setContract(data);
    } catch {
      setError("Pflegevertrag konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSign = async (base64Png: string) => {
    if (!signerName.trim()) return;
    setActionLoading(true);
    try {
      await signContract(id, {
        signerName: signerName.trim(),
        signerRole,
        signatureData: base64Png,
      });
      setShowSignature(false);
      await load();
    } catch {
      setError("Unterschrift konnte nicht gespeichert werden.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateTours = async () => {
    setActionLoading(true);
    try {
      await generateTours(id);
      setError(null);
    } catch {
      setError("Touren konnten nicht generiert werden.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <p className="text-body text-slate-500 dark:text-slate-400">Wird geladen…</p>
      </div>
    );
  }

  if (error || !contract) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <p className="text-body text-error-600 dark:text-error-400">
            {error ?? "Nicht gefunden"}
          </p>
          <Button size="sm" variant="secondary" onClick={() => router.push("/vertraege")}>
            Zurück zur Liste
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/vertraege")}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-400"
            aria-label="Zurück"
          >
            ←
          </button>
          <div className="flex-1">
            <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
              {contract.contractNumber}
            </h1>
          </div>
          <PflegevertragStatusBadge status={contract.status} size="sm" />
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Overview */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">Übersicht</h2>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Gültig ab</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {new Date(contract.validFrom).toLocaleDateString("de-DE")}
                </dd>
              </div>
              {contract.validTo && (
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Gültig bis</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {new Date(contract.validTo).toLocaleDateString("de-DE")}
                  </dd>
                </div>
              )}
              {contract.careGoals && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400 mb-1">Pflegeziele</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{contract.careGoals}</dd>
                </div>
              )}
              {contract.paymentTerms && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400 mb-1">Zahlungsbedingungen</dt>
                  <dd className="text-slate-900 dark:text-slate-100">{contract.paymentTerms}</dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        {/* Leistungen */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Leistungen ({contract.leistungen.length})
            </h2>
          </CardHeader>
          <CardContent>
            {contract.leistungen.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Keine Leistungen.</p>
            ) : (
              contract.leistungen.map((l) => (
                <div
                  key={l.id}
                  className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-700 last:border-0 text-sm"
                >
                  <span className="text-slate-900 dark:text-slate-100">{l.description}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {l.unitsPerPeriod}×{" "}
                    {l.frequency === "daily"
                      ? "tägl."
                      : l.frequency === "weekly"
                        ? "wöch."
                        : "b. Bedarf"}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Signatures */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Unterschriften
            </h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {contract.signatures.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Noch keine Unterschriften.
              </p>
            ) : (
              contract.signatures.map((sig) => <SignatureCard key={sig.id} signature={sig} />)
            )}

            {!showSignature && contract.status !== "terminated" && (
              <Button
                variant="primary"
                size="md"
                className="w-full mt-2"
                onClick={() => setShowSignature(true)}
              >
                + Unterschrift hinzufügen
              </Button>
            )}

            {showSignature && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {/* biome-ignore lint/a11y/noLabelWithoutControl: label for adjacent sibling input; htmlFor not feasible without stable id */}
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Name des Unterzeichners
                    </label>
                    <input
                      type="text"
                      className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      value={signerName}
                      onChange={(e) => setSignerName(e.target.value)}
                      placeholder="Vor- und Nachname"
                    />
                  </div>
                  <div>
                    {/* biome-ignore lint/a11y/noLabelWithoutControl: label for adjacent sibling select; htmlFor not feasible without stable id */}
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Rolle
                    </label>
                    <select
                      className="w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      value={signerRole}
                      onChange={(e) => setSignerRole(e.target.value as SignerRole)}
                    >
                      <option value="patient">Patient/in</option>
                      <option value="guardian">Betreuer/in</option>
                      <option value="staff">Pflegekraft</option>
                      <option value="supervisor">Vorgesetzte/r</option>
                    </select>
                  </div>
                </div>
                {signerName.trim() && (
                  <SignatureCapture
                    signerName={signerName}
                    onConfirm={handleSign}
                    onCancel={() => setShowSignature(false)}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* DSGVO Annexes + Digital Signature */}
        <VertragAnnexSection
          contractId={id}
          onAllSigned={load}
          onSigned={() => setAnnexRefreshKey((k) => k + 1)}
        />

        {/* Einwilligungs-Audit-Trail */}
        <EinwilligungsAuditTrail contractId={id} refreshKey={annexRefreshKey} />

        {/* Actions */}
        <div className="space-y-2">
          <Button
            variant="secondary"
            size="lg"
            className="w-full"
            onClick={handleGenerateTours}
            disabled={actionLoading || contract.status !== "active"}
          >
            Touren generieren
          </Button>
          <a
            href={getContractPdfUrl(id)}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center py-3 text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline min-h-[44px] flex items-center justify-center"
          >
            Vertrag als PDF
          </a>
        </div>
      </div>
    </div>
  );
};

PflegevertragDetailView.displayName = "PflegevertragDetailView";
