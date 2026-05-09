"use client";

import type React from "react";
import type { VerordnungsParsedData } from "@/lib/api/leistungsplanung";

interface VerordnungsPreviewProps {
  data: VerordnungsParsedData;
}

export const VerordnungsPreview: React.FC<VerordnungsPreviewProps> = ({
  data,
}) => {
  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-slate-50 dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
        <PreviewRow label="Art" value={data.art} />
        <PreviewRow label="Datum" value={data.datum} />
        <PreviewRow label="Arzt" value={data.arzt} />
      </div>

      {data.diagnosen.length > 0 && (
        <div>
          <p className="text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
            Diagnosen
          </p>
          <ul className="space-y-1">
            {data.diagnosen.map((d) => (
              <li
                key={d}
                className="text-body text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded px-3 py-1.5"
              >
                {d}
              </li>
            ))}
          </ul>
        </div>
      )}

      {data.leistungen.length > 0 && (
        <div>
          <p className="text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
            Leistungen
          </p>
          <ul className="space-y-1">
            {data.leistungen.map((l) => (
              <li
                key={l}
                className="text-body text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 rounded px-3 py-1.5"
              >
                {l}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const PreviewRow: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <div className="flex items-start gap-3 px-3 py-2.5">
    <span className="text-caption text-slate-500 dark:text-slate-400 w-16 shrink-0">
      {label}
    </span>
    <span className="text-body text-slate-900 dark:text-slate-50 flex-1">
      {value || "–"}
    </span>
  </div>
);

VerordnungsPreview.displayName = "VerordnungsPreview";
