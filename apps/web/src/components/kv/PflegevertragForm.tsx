"use client";

import type React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { generateContract } from "@/lib/api/kv";
import type { CreateContractInput } from "@/lib/api/kv";

interface PflegevertragFormProps {
  estimateId: string;
  estimateNumber: string;
}

export const PflegevertragForm: React.FC<PflegevertragFormProps> = ({
  estimateId,
  estimateNumber,
}) => {
  const router = useRouter();
  const [validFrom, setValidFrom] = useState("");
  const [validTo, setValidTo] = useState("");
  const [careGoals, setCareGoals] = useState("");
  const [specialRequirements, setSpecialRequirements] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validFrom) {
      setError("Bitte Vertragsbeginn angeben.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload: CreateContractInput = {
        validFrom,
        validTo: validTo || undefined,
        careGoals: careGoals.trim() || undefined,
        specialRequirements: specialRequirements.trim() || undefined,
        paymentTerms: paymentTerms.trim() || undefined,
      };
      const contract = await generateContract(estimateId, payload);
      router.push(`/vertraege/${contract.id}`);
    } catch {
      setError("Pflegevertrag konnte nicht erstellt werden.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-400"
            aria-label="Zurück"
          >
            ←
          </button>
          <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
            Pflegevertrag aus {estimateNumber}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="px-4 py-6 space-y-4">
        {error && (
          <div className="bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-md px-4 py-3 text-sm text-error-700 dark:text-error-300">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Vertragsdaten
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              id="validFrom"
              label="Vertragsbeginn *"
              type="date"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
              required
            />
            <Input
              id="validTo"
              label="Vertragsende (optional)"
              type="date"
              value={validTo}
              onChange={(e) => setValidTo(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Vertragsinhalt
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label
                htmlFor="careGoals"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Pflegeziele (optional)
              </label>
              <textarea
                id="careGoals"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 min-h-[88px] resize-y"
                value={careGoals}
                onChange={(e) => setCareGoals(e.target.value)}
                placeholder="Pflegeziele beschreiben…"
              />
            </div>
            <div>
              <label
                htmlFor="specialReq"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Besonderheiten (optional)
              </label>
              <textarea
                id="specialReq"
                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 min-h-[88px] resize-y"
                value={specialRequirements}
                onChange={(e) => setSpecialRequirements(e.target.value)}
                placeholder="Besondere Anforderungen…"
              />
            </div>
            <Input
              id="paymentTerms"
              label="Zahlungsbedingungen (optional)"
              type="text"
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="z.B. Zahlung innerhalb 30 Tagen"
            />
          </CardContent>
        </Card>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting ? "Wird erstellt…" : "Pflegevertrag erstellen"}
        </Button>
      </form>
    </div>
  );
};

PflegevertragForm.displayName = "PflegevertragForm";
