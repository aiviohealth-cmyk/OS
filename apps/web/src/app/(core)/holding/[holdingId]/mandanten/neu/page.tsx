"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { ArrowLeft } from "@/components/icons/lucide-compat";

import { apiClient } from "@/lib/api/client";
import { toast } from "@/hooks/useToast";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const BUNDESLAENDER_MAP: Record<string, string> = {
  BW: "Baden-Württemberg",
  BY: "Bayern",
  BE: "Berlin",
  BB: "Brandenburg",
  HB: "Bremen",
  HH: "Hamburg",
  HE: "Hessen",
  MV: "Mecklenburg-Vorpommern",
  NI: "Niedersachsen",
  NW: "Nordrhein-Westfalen",
  RP: "Rheinland-Pfalz",
  SL: "Saarland",
  SN: "Sachsen",
  ST: "Sachsen-Anhalt",
  SH: "Schleswig-Holstein",
  TH: "Thüringen",
};

const IK_REGEX = /^[0-9]{9}$/;

interface IKCheckResponse {
  available: boolean;
}

export default function MandantAnlegenPage() {
  const router = useRouter();
  const params = useParams();
  const holdingId = params.holdingId as string;

  const [form, setForm] = useState({
    name: "",
    ikNummer: "",
    bundesland: "",
    strasse: "",
    plz: "",
    ort: "",
    adminEmail: "",
  });

  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [ikChecking, setIkChecking] = useState(false);
  const [ikAvailable, setIkAvailable] = useState<boolean | null>(null);
  const [ikError, setIkError] = useState<string | null>(null);
  const ikDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ikAbortRef = useRef<AbortController | null>(null);

  const [rbacLoading, setRbacLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: holdingId is used inside checkHoldingAccess
  useEffect(() => {
    checkHoldingAccess();
  }, [holdingId]);

  async function checkHoldingAccess() {
    try {
      const memberships =
        await apiClient.get<{ holding: { id: string; name: string }; roles: string[] }[]>(
          "/api/v1/holdings"
        );
      const membership = memberships.find((m) => m.holding.id === holdingId);
      if (membership?.roles.some((r) => r === "holding_admin" || r === "admin")) {
        setHasAccess(true);
      } else {
        setHasAccess(false);
        toast.error("Zugriff verweigert");
        router.replace(`/holding/${holdingId}/mandanten`);
      }
    } catch {
      setHasAccess(false);
      toast.error("Zugriff verweigert");
      router.replace(`/holding/${holdingId}/mandanten`);
    } finally {
      setRbacLoading(false);
    }
  }

  const validateIKSyntax = useCallback((value: string) => {
    if (!value) return null;
    if (!IK_REGEX.test(value)) {
      return "IK-Nummer muss 9-stellig numerisch sein";
    }
    return null;
  }, []);

  const checkIKAvailability = useCallback(async (value: string) => {
    if (ikAbortRef.current) {
      ikAbortRef.current.abort();
    }
    const controller = new AbortController();
    ikAbortRef.current = controller;

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/v1/ik-nummern/check?ik=${value}`,
        {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth-token") || ""}`,
          },
        }
      );

      if (!res.ok) {
        if (res.status >= 500) {
          setIkAvailable(null);
          setIkError("IK-Prüfung nicht verfügbar — kann trotzdem gespeichert werden");
        } else {
          const body = await res.json().catch(() => ({}));
          setIkAvailable(body.available);
          setIkError(null);
          if (!body.available) {
            setErrors((prev) => ({
              ...prev,
              ikNummer: "IK-Nummer bereits vergeben",
            }));
          }
        }
        return;
      }

      const data: IKCheckResponse = await res.json();
      setIkAvailable(data.available);
      setIkError(null);
      if (!data.available) {
        setErrors((prev) => ({
          ...prev,
          ikNummer: "IK-Nummer bereits vergeben",
        }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          if (next.ikNummer === "IK-Nummer bereits vergeben") {
            next.ikNummer = undefined;
          }
          return next;
        });
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setIkAvailable(null);
      setIkError("IK-Prüfung nicht verfügbar — kann trotzdem gespeichert werden");
    } finally {
      setIkChecking(false);
    }
  }, []);

  const handleIKChange = (value: string) => {
    setForm((prev) => ({ ...prev, ikNummer: value }));
    setIkError(null);

    if (errors.ikNummer && errors.ikNummer === "IK-Nummer bereits vergeben") {
      setErrors((prev) => {
        const next = { ...prev };
        next.ikNummer = undefined;
        return next;
      });
    }

    const syntaxError = validateIKSyntax(value);
    if (syntaxError) {
      setIkAvailable(null);
      setIkChecking(false);
      setErrors((prev) => ({ ...prev, ikNummer: syntaxError }));
      return;
    }

    if (value.length === 9) {
      setIkChecking(true);
      if (ikDebounceRef.current) clearTimeout(ikDebounceRef.current);
      ikDebounceRef.current = setTimeout(() => checkIKAvailability(value), 500);
    } else {
      setIkAvailable(null);
      setIkChecking(false);
    }
  };

  useEffect(() => {
    return () => {
      if (ikDebounceRef.current) clearTimeout(ikDebounceRef.current);
      if (ikAbortRef.current) ikAbortRef.current.abort();
    };
  }, []);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!form.name.trim()) {
      newErrors.name = "Name des Pflegedienstes ist erforderlich";
    }

    if (!form.ikNummer.trim()) {
      newErrors.ikNummer = "IK-Nummer ist erforderlich";
    } else if (!IK_REGEX.test(form.ikNummer)) {
      newErrors.ikNummer = "IK-Nummer muss 9-stellig numerisch sein";
    }

    if (!form.bundesland) {
      newErrors.bundesland = "Bundesland ist erforderlich";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/v1/holdings/${holdingId}/mandanten`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("auth-token") || ""}`,
          },
          body: JSON.stringify({
            name: form.name.trim(),
            slug: form.name
              .trim()
              .toLowerCase()
              .replace(/\s+/g, "-")
              .replace(/[^a-z0-9-]/g, ""),
            bundesland: form.bundesland,
            ikNummer: form.ikNummer.trim(),
            strasse: form.strasse.trim() || undefined,
            plz: form.plz.trim() || undefined,
            ort: form.ort.trim() || undefined,
            adminEmail: form.adminEmail.trim() || undefined,
          }),
        }
      );

      if (res.status === 409) {
        setErrors((prev) => ({
          ...prev,
          ikNummer: "IK-Nummer bereits vergeben",
        }));
        return;
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setSubmitError(body.error || "Fehler beim Anlegen des Mandanten");
        return;
      }

      toast.success("Mandant erfolgreich angelegt");
      router.push(`/holding/${holdingId}/mandanten`);
    } catch {
      setSubmitError("Verbindungsfehler. Bitte erneut versuchen.");
    } finally {
      setSubmitting(false);
    }
  };

  if (rbacLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (hasAccess === false) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-2xl mx-auto px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
            aria-label="Zurück"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
            Neuen Mandanten anlegen
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Stammdaten */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
              Stammdaten
            </h2>
            <div className="space-y-4">
              <Input
                label="Name des Pflegedienstes"
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                error={errors.name}
                placeholder="z.B. Pflegedienst Müller GmbH"
                maxLength={255}
                required
              />

              <div>
                <Input
                  label="IK-Nummer"
                  value={form.ikNummer}
                  onChange={(e) => handleIKChange(e.target.value)}
                  error={errors.ikNummer || undefined}
                  placeholder="9-stellige IK-Nummer"
                  maxLength={9}
                  inputMode="numeric"
                  required
                />
                <div className="mt-1">
                  {ikChecking && (
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                      <span className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin inline-block" />
                      IK-Nummer wird geprüft...
                    </p>
                  )}
                  {!ikChecking && ikAvailable === true && form.ikNummer.length === 9 && (
                    <p className="text-sm text-green-600">IK-Nummer verfügbar</p>
                  )}
                  {!ikChecking && ikError && <p className="text-sm text-yellow-600">{ikError}</p>}
                </div>
              </div>

              <Select
                label="Bundesland"
                value={form.bundesland}
                onChange={(e) => handleChange("bundesland", e.target.value)}
                error={errors.bundesland}
                required
              >
                <option value="">Bitte wählen</option>
                {Object.entries(BUNDESLAENDER_MAP).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Section 2: Adresse & Kontakt */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
              Adresse & Kontakt
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Optional — kann später ergänzt werden
            </p>
            <div className="space-y-4">
              <Input
                label="Straße"
                value={form.strasse}
                onChange={(e) => handleChange("strasse", e.target.value)}
                placeholder="z.B. Hauptstraße 123"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="PLZ"
                  value={form.plz}
                  onChange={(e) => handleChange("plz", e.target.value)}
                  placeholder="z.B. 50667"
                  maxLength={5}
                  inputMode="numeric"
                />
                <Input
                  label="Ort"
                  value={form.ort}
                  onChange={(e) => handleChange("ort", e.target.value)}
                  placeholder="z.B. Köln"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Admin-User einladen */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4">
              Admin-User einladen
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Optional — wird eingeladen wenn ausgefüllt
            </p>
            <Input
              label="E-Mail-Adresse"
              type="email"
              value={form.adminEmail}
              onChange={(e) => handleChange("adminEmail", e.target.value)}
              placeholder="z.B. admin@pflegedienst.de"
            />
          </div>

          {submitError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
              <p className="text-sm text-red-700 dark:text-red-400">{submitError}</p>
            </div>
          )}

          <div className="flex gap-3 pt-2 pb-8">
            <Button
              type="button"
              variant="secondary"
              onClick={() => router.back()}
              className="flex-1"
            >
              Abbrechen
            </Button>
            <Button type="submit" variant="primary" isLoading={submitting} className="flex-1">
              + Mandant
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
