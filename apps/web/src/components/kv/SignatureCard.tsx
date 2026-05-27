"use client";

import type { DocumentSignature, SignerRole } from "@/lib/api/kv";
import type React from "react";

interface SignatureCardProps {
  signature: DocumentSignature;
}

const roleLabels: Record<SignerRole, string> = {
  patient: "Patient/in",
  guardian: "Betreuer/in",
  staff: "Pflegekraft",
  supervisor: "Vorgesetzte/r",
};

export const SignatureCard: React.FC<SignatureCardProps> = ({ signature }) => {
  const signedDate = new Date(signature.signedAt).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="border border-slate-200 dark:border-slate-700 rounded-md p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {signature.signerName}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {roleLabels[signature.signerRole]} · {signedDate}
          </p>
        </div>
        <span className="text-success-600 dark:text-success-400 text-xs font-medium">
          ✓ Unterzeichnet
        </span>
      </div>
      {signature.signatureData && (
        <div className="bg-slate-50 dark:bg-slate-800 rounded p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={signature.signatureData}
            alt={`Unterschrift von ${signature.signerName}`}
            className="max-h-20 w-auto"
          />
        </div>
      )}
    </div>
  );
};

SignatureCard.displayName = "SignatureCard";
