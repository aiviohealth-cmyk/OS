"use client";

import { SignaturStatusBadge } from "@/components/kv/SignaturStatusBadge";
import type { SignatureStatus } from "@/components/kv/SignaturStatusBadge";
import { Clock, FileText, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";

export interface LpVersionSummary {
  id: string;
  version: number;
  status: string;
  validFrom?: string;
  kvStatus?: string;
  signatureStatus?: SignatureStatus;
  kvGeneratedAt?: string;
}

interface VersionsHeaderProps {
  plan: LpVersionSummary;
  versions: LpVersionSummary[];
  selectedVersionId: string;
  onSelectVersion: (id: string) => void;
  onKvErstellen: () => void;
  onSignaturUpload: () => void;
}

export function VersionsHeader({
  plan,
  versions,
  selectedVersionId,
  onSelectVersion,
  onKvErstellen,
  onSignaturUpload,
}: VersionsHeaderProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const currentVersion = versions.find((v) => v.id === selectedVersionId) ?? plan;
  const hasKv =
    currentVersion.kvStatus === "kv_erstellt" ||
    currentVersion.kvStatus === "pflegevertrag_erstellt";
  const hasSignature = currentVersion.signatureStatus && currentVersion.signatureStatus !== "none";
  const canCreateKv =
    plan.status === "freigegeben" &&
    currentVersion.kvStatus !== "kv_erstellt" &&
    currentVersion.kvStatus !== "pflegevertrag_erstellt";

  return (
    <div className="flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border border-gray-200 gap-3 flex-wrap">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative" ref={ref}>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-lg text-xs font-medium text-gray-700 border border-gray-200 transition-colors"
          >
            <span>Version {currentVersion.version}</span>
            <ChevronDown className="w-3 h-3" />
          </button>
          {open && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-20 py-1">
              {versions.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    onSelectVersion(v.id);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-gray-50 transition-colors ${
                    v.id === selectedVersionId ? "bg-gray-50 font-semibold" : ""
                  }`}
                >
                  <span>Version {v.version}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      v.status === "entwurf"
                        ? "bg-amber-50 text-amber-700"
                        : v.status === "freigegeben"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {v.status === "entwurf"
                      ? "Entwurf"
                      : v.status === "freigegeben"
                        ? "Freigegeben"
                        : v.status}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {currentVersion.validFrom && (
          <span className="text-xs text-gray-400 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            ab {new Date(currentVersion.validFrom).toLocaleDateString("de-DE")}
          </span>
        )}

        {hasKv && (
          <div className="flex items-center gap-1.5 text-xs">
            <FileText className="w-3 h-3 text-purple-500" />
            <span className="text-purple-600 font-medium">KV erstellt</span>
            {currentVersion.kvGeneratedAt && (
              <span className="text-gray-400">
                {new Date(currentVersion.kvGeneratedAt).toLocaleDateString("de-DE")}
              </span>
            )}
          </div>
        )}

        {hasSignature && <SignaturStatusBadge status={currentVersion.signatureStatus!} size="sm" />}
      </div>

      <div className="flex items-center gap-2">
        {canCreateKv && (
          <button
            type="button"
            onClick={onKvErstellen}
            className="px-3 py-1.5 text-xs font-medium bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            KV erstellen
          </button>
        )}
        {hasKv && !hasSignature && (
          <button
            type="button"
            onClick={onSignaturUpload}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Signatur hochladen
          </button>
        )}
      </div>
    </div>
  );
}
