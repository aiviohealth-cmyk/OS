"use client";

import * as React from "react";
import { FileText, Download } from "lucide-react";
import { ReadonlySectionCard } from "./SectionCard";
import type { StaffDocument } from "@/lib/api/profile-staff";
import { getProfileDocumentDownloadUrl } from "@/lib/api/profile-staff";
import { useToast } from "@/components/ui/Toaster";

interface Props {
  documents: StaffDocument[] | null;
  loading: boolean;
  staffId: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  arbeitsvertrag: "Arbeitsvertrag",
  lohnabrechnung: "Lohnabrechnung",
  zeugnis: "Zeugnis",
  zertifikat: "Zertifikat",
  sonstiges: "Sonstiges",
};

const TYPE_ORDER = ["arbeitsvertrag", "lohnabrechnung", "zeugnis", "zertifikat", "sonstiges"];

function groupByType(documents: StaffDocument[]): Map<string, StaffDocument[]> {
  const groups = new Map<string, StaffDocument[]>();
  for (const doc of documents) {
    const key = doc.type || "sonstiges";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(doc);
  }
  return groups;
}

export function DokumenteSection({ documents, loading, staffId }: Props) {
  const toast = useToast();

  async function handleDownload(doc: StaffDocument) {
    if (!staffId) return;
    try {
      const url = await getProfileDocumentDownloadUrl(doc.id, staffId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Dokument konnte nicht geladen werden");
    }
  }

  if (loading && !documents) {
    return (
      <ReadonlySectionCard
        title="Dokumente"
        icon={<FileText className="w-5 h-5" aria-hidden="true" />}
        hint="Diese Angaben werden von Ihrer Pflegedienstleitung verwaltet."
      >
        <p className="text-sm text-gray-400">Laden…</p>
      </ReadonlySectionCard>
    );
  }

  const docData = documents || [];

  return (
    <ReadonlySectionCard
      title="Dokumente"
      icon={<FileText className="w-5 h-5" aria-hidden="true" />}
      hint="Diese Angaben werden von Ihrer Pflegedienstleitung verwaltet."
    >
      {docData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <FileText className="w-10 h-10 text-gray-300 mb-3" aria-hidden="true" />
          <p className="text-sm text-gray-500">Noch keine Dokumente hinterlegt.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {(() => {
            const grouped = groupByType(docData);
            const orderedKeys = TYPE_ORDER.filter((k) => grouped.has(k));
            const otherKeys = Array.from(grouped.keys()).filter((k) => !TYPE_ORDER.includes(k));
            const allKeys = [...orderedKeys, ...otherKeys];

            return allKeys.map((type) => {
              const docs = grouped.get(type)!;
              return (
                <div key={type}>
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    {TYPE_LABELS[type] || type}
                  </h3>
                  <div className="space-y-1.5">
                    {docs.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between py-1.5 px-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText
                            className="w-4 h-4 text-gray-400 flex-shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-sm text-[var(--brand-ink)] truncate">
                            {doc.name}
                          </span>
                          <span className="text-xs text-gray-400 flex-shrink-0">
                            {new Date(doc.createdAt).toLocaleDateString("de-DE")}
                          </span>
                        </div>
                        {doc.id && staffId && (
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className="flex items-center gap-1 text-xs text-[var(--color-info)] hover:underline min-h-[44px] min-w-[44px] justify-center flex-shrink-0 ml-2"
                            aria-label={`${doc.name} herunterladen`}
                          >
                            <Download className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            });
          })()}
        </div>
      )}
    </ReadonlySectionCard>
  );
}
