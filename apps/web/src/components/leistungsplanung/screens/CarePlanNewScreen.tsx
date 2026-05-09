"use client";

import type React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CarePlanEditor } from "../CarePlanEditor";
import { Button } from "@/components/atoms/Button";
import {
  useCreateLeistungsplan,
  useLeistungskomplexe,
} from "@/hooks/useLeistungsplanung";
import type { LeistungItem } from "@/lib/api/leistungsplanung";

interface CarePlanNewScreenProps {
  patientId: string;
}

export function CarePlanNewScreen({ patientId }: CarePlanNewScreenProps) {
  const router = useRouter();
  const [titel, setTitel] = useState("");
  const [leistungen, setLeistungen] = useState<LeistungItem[]>([]);
  const [titleError, setTitleError] = useState("");

  const { data: lkItems = [], isLoading: lkLoading } = useLeistungskomplexe();
  const create = useCreateLeistungsplan();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titel.trim()) {
      setTitleError("Titel ist erforderlich.");
      return;
    }
    setTitleError("");

    const plan = await create.mutateAsync({
      patientId,
      titel: titel.trim(),
      leistungen: leistungen.map(({ id: _id, lk: _lk, ...rest }) => rest),
    });
    router.push(`/patients/${patientId}/leistungsplanung/${plan.id}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="min-h-touch min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          aria-label="Zurück"
        >
          ←
        </button>
        <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50 flex-1">
          Neuer Plan
        </h1>
      </header>

      <form
        onSubmit={handleSubmit}
        className="px-4 py-4 space-y-5 max-w-2xl mx-auto"
      >
        <div>
          <label
            htmlFor="plan-titel"
            className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Titel *
          </label>
          <input
            id="plan-titel"
            type="text"
            value={titel}
            onChange={(e) => {
              setTitel(e.target.value);
              if (titleError) setTitleError("");
            }}
            placeholder="z.B. Grundpflege Mo–Fr"
            className="
              min-h-touch w-full rounded-md border border-slate-300 dark:border-slate-600
              bg-white dark:bg-slate-900 text-body text-slate-900 dark:text-slate-50
              px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500
            "
            aria-invalid={!!titleError}
            aria-describedby={titleError ? "titel-error" : undefined}
          />
          {titleError && (
            <p
              id="titel-error"
              className="text-caption text-error-600 dark:text-error-400 mt-1"
            >
              {titleError}
            </p>
          )}
        </div>

        <div>
          <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50 mb-3">
            Leistungen
          </h2>
          {lkLoading ? (
            <div className="h-24 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-lg" />
          ) : (
            <CarePlanEditor
              leistungen={leistungen}
              lkItems={lkItems}
              onChange={setLeistungen}
            />
          )}
        </div>

        {create.isError && (
          <p className="text-caption text-error-600 dark:text-error-400 text-center">
            Fehler beim Erstellen. Bitte erneut versuchen.
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          isLoading={create.isPending}
        >
          Plan erstellen
        </Button>
      </form>
    </div>
  );
}
