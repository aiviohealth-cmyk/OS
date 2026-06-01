// @ts-nocheck
"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api/client";

interface BtmAdministration {
  id: string;
  medicationName: string;
  concentration?: string;
  dosage: string;
  route: string;
  timeOfAdministration: string;
  administeredBy: string;
  createdAt: string;
}

export default function BtmTagesnachweis() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;

  const [administrations, setAdministrations] = useState<BtmAdministration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchAdministrations = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = localStorage.getItem("auth-token");
        const today = new Date().toISOString().slice(0, 10);
        const response = await fetch(
          `/api/v1/clients/${patientId}/btm-administrations?date=${today}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Fehler beim Laden der BTM-Daten");
        }

        const data = await response.json();
        setAdministrations(data.data || data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Fehler beim Laden");
      } finally {
        setLoading(false);
      }
    };

    fetchAdministrations();
  }, [patientId]);

  const handleExportPdf = async () => {
    setIsExporting(true);
    setError(null);

    try {
      const token = localStorage.getItem("auth-token");
      const today = new Date().toISOString().slice(0, 10);
      const response = await fetch(
        `/api/v1/clients/${patientId}/btm-tagesnachweis.pdf?date=${today}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `btm-tagesnachweis-${patientId}-${today}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        throw new Error("PDF-Export fehlgeschlagen");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Export");
    } finally {
      setIsExporting(false);
    }
  };

  const formatTime = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString("de-DE", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium"
            >
              <span>←</span> Zurück
            </button>
            <h1 className="text-base font-semibold text-gray-900">BTM-Tagesnachweis</h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchAdministrations}
                disabled={loading}
                className="text-sm font-medium text-gray-600 hover:text-gray-900 disabled:opacity-50"
              >
                Aktualisieren
              </button>
              <button
                type="button"
                onClick={() => router.push(`/doku/${patientId}/btm`)}
                className="text-sm font-medium text-[var(--brand-ink)] hover:text-[var(--brand-slate)]"
              >
                + Gabe
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Heute dokumentiert</h2>
              <p className="text-sm text-gray-600">
                {new Date().toLocaleDateString("de-DE", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting || administrations.length === 0}
              className="px-4 py-2 text-sm font-medium text-[var(--brand-ink)] border border-gray-300 rounded-lg hover:bg-[var(--brand-mist)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? "Exportiere..." : "PDF exportieren"}
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--brand-ink)]" />
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          ) : administrations.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">Keine BTM-Gaben heute dokumentiert</p>
              <button
                type="button"
                onClick={() => router.push(`/doku/${patientId}/btm`)}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-lg hover:bg-[var(--brand-slate)]"
              >
                Erste Gabe dokumentieren
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                        Uhrzeit
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                        Medikament
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                        Dosis
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                        Applikation
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">
                        Signiert von
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {administrations.map((admin) => (
                      <tr key={admin.id} className="border-b border-gray-100 last:border-0">
                        <td className="py-3 px-4 text-sm text-gray-900">
                          {formatTime(admin.timeOfAdministration)}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">
                          {admin.medicationName}
                          {admin.concentration && (
                            <span className="text-gray-500 text-xs"> ({admin.concentration})</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-900">{admin.dosage}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">{admin.route}</td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          {admin.administeredBy || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
