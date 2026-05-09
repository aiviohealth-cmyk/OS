"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { LnStatusBadge } from "./LnStatusBadge";
import { ServiceRecordItemRow } from "./ServiceRecordItemRow";
import { SignatureCapture } from "./SignatureCapture";
import { SignatureCard } from "./SignatureCard";
import {
  getServiceRecord,
  signServiceRecord,
  getServiceRecordPdfUrl,
} from "@/lib/api/kv";
import type { LeistungsnachweisDetail, SignerRole } from "@/lib/api/kv";

interface LeistungsnachweisDetailViewProps {
  id: string;
}

export const LeistungsnachweisDetailView: React.FC<
  LeistungsnachweisDetailViewProps
> = ({ id }) => {
  const router = useRouter();
  const [record, setRecord] = useState<LeistungsnachweisDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSignature, setShowSignature] = useState(false);
  const [signerName, setSignerName] = useState("");
  const [signerRole, setSignerRole] = useState<SignerRole>("patient");
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getServiceRecord(id);
      setRecord(data);
    } catch {
      setError("Leistungsnachweis konnte nicht geladen werden.");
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
      await signServiceRecord(id, {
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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <p className="text-body text-slate-500 dark:text-slate-400">
          Wird geladen…
        </p>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <p className="text-body text-error-600 dark:text-error-400">
            {error ?? "Nicht gefunden"}
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => router.push("/leistungsnachweise")}
          >
            Zurück zur Liste
          </Button>
        </div>
      </div>
    );
  }

  const canSign = record.status === "draft" || record.status === "signed";

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/leistungsnachweise")}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-400"
            aria-label="Zurück"
          >
            ←
          </button>
          <div className="flex-1">
            <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
              Leistungsnachweis
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {new Date(record.serviceDate).toLocaleDateString("de-DE")}
            </p>
          </div>
          <LnStatusBadge status={record.status} size="sm" />
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Overview */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Details
            </h2>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">
                  Leistungsdatum
                </dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {new Date(record.serviceDate).toLocaleDateString("de-DE")}
                </dd>
              </div>
              {record.signedAt && (
                <div className="flex justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">
                    Unterzeichnet
                  </dt>
                  <dd className="font-medium text-success-700 dark:text-success-300">
                    {new Date(record.signedAt).toLocaleString("de-DE")}
                  </dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        {/* Items */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Erbrachte Leistungen ({record.items.length})
            </h2>
          </CardHeader>
          <CardContent>
            {record.items.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Keine Positionen.
              </p>
            ) : (
              record.items.map((item) => (
                <ServiceRecordItemRow key={item.id} item={item} />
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
            {record.signatures.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Noch keine Unterschriften.
              </p>
            ) : (
              record.signatures.map((sig) => (
                <SignatureCard key={sig.id} signature={sig} />
              ))
            )}

            {canSign && !showSignature && (
              <Button
                variant="primary"
                size="lg"
                className="w-full mt-2"
                onClick={() => setShowSignature(true)}
              >
                Unterschreiben & Einreichen
              </Button>
            )}

            {showSignature && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    {/* biome-ignore lint/a11y/noLabelWithoutControl: label for adjacent sibling input; htmlFor not feasible without stable id */}
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      Name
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
                      onChange={(e) =>
                        setSignerRole(e.target.value as SignerRole)
                      }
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

        {/* PDF */}
        <a
          href={getServiceRecordPdfUrl(id)}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center py-3 text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline min-h-[44px] flex items-center justify-center"
        >
          Leistungsnachweis als PDF
        </a>
      </div>
    </div>
  );
};

LeistungsnachweisDetailView.displayName = "LeistungsnachweisDetailView";
