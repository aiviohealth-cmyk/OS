"use client";

import { useFormValidation } from "@/hooks/useFormValidation";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import DemoBanner from "./components/DemoBanner";
import GooglePlacesAutocomplete from "./components/GooglePlacesAutocomplete";
import { type Stage1FormData, stage1Schema } from "./lib/schema";

export default function Stage1Page() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    // Redirect to onboarding if not completed
    if (typeof window !== "undefined") {
      if (localStorage.getItem("onboarding_completed") !== "true") {
        router.replace("/onboarding");
      }
    }
  }, [router]);

  const { values, errors, touched, handleChange, handleBlur, handleSubmit, setFieldError } =
    useFormValidation({
      initialValues: {
        serviceName: "",
        location: "",
        phone: "",
      },
      validate: (values) => {
        const result = stage1Schema.safeParse(values);
        if (result.success) return {};
        const errs: Record<string, string> = {};
        for (const issue of result.error.issues) {
          const key = issue.path[0] as string;
          if (key && !errs[key]) errs[key] = issue.message;
        }
        return errs;
      },
      onSubmit: async (values) => {
        const typed = values as Stage1FormData;
        setSubmitError(null);
        try {
          const response = await fetch("/api/auth/signup", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(typed),
          });

          if (response.ok) {
            localStorage.setItem("onboarding-tenant-name", typed.serviceName);
            router.push("/dashboard");
          } else {
            const errorData = await response.json();
            setFieldError(errorData.field, errorData.message);
            setSubmitError(errorData.message);
          }
        } catch {
          setSubmitError("Netzwerkfehler. Bitte erneut versuchen.");
        }
      },
    });

  const handleExitDemo = () => {
    // Logic to exit demo mode and start SEPA mandate flow
    router.push("/sepa-mandate");
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-start justify-center py-8 px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Willkommen!</h1>
          <p className="text-gray-600 mt-2">Los geht's mit Ihrem digitalen Pflegedienst.</p>
        </div>
        <Stage1Form
          values={values as Stage1FormData}
          errors={errors}
          touched={touched}
          handleChange={handleChange}
          handleBlur={handleBlur}
          handleSubmit={handleSubmit}
          submitError={submitError}
        />
        <DemoBanner onExitDemo={handleExitDemo} />
      </div>
    </main>
  );
}

interface Stage1FormProps {
  values: Stage1FormData;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  handleBlur: (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  handleSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  submitError: string | null;
}

function Stage1Form({
  values,
  errors,
  touched,
  handleChange,
  handleBlur,
  handleSubmit,
  submitError,
}: Stage1FormProps) {
  const [location, setLocation] = useState(values.location);
  const [locationTouched, setLocationTouched] = useState(false);

  const handleLocationChange = (value: string) => {
    setLocation(value);
    handleChange({
      target: { name: "location", value } as const,
    } as React.ChangeEvent<HTMLInputElement>);
  };

  const handleLocationSelect = (suggestion: { name: string }) => {
    setLocation(suggestion.name);
    handleChange({
      target: { name: "location", value: suggestion.name } as const,
    } as React.ChangeEvent<HTMLInputElement>);
  };

  const handleLocationBlur = () => {
    setLocationTouched(true);
    handleBlur({
      target: { name: "location" } as const,
    } as React.FocusEvent<HTMLInputElement>);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-gray-200 p-6 sm:p-8 space-y-6"
    >
      <div className="space-y-6">
        <div>
          <label htmlFor="serviceName" className="block text-sm font-medium text-gray-700 mb-1">
            Pflegedienst-Name
            <span className="text-red-500 ml-1">*</span>
          </label>
          <input
            id="serviceName"
            name="serviceName"
            type="text"
            value={values.serviceName}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="Pflegedienst Müller GmbH"
            aria-invalid={errors.serviceName ? "true" : "false"}
            aria-describedby={errors.serviceName ? "serviceName-error" : undefined}
            className="w-full px-3 py-3 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent focus:ring-[var(--color-info)]"
          />
          {touched.serviceName && errors.serviceName && (
            <p id="serviceName-error" className="mt-1 text-xs text-red-600" role="alert">
              {errors.serviceName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
            Ort/Adresse
            <span className="text-red-500 ml-1">*</span>
          </label>
          <GooglePlacesAutocomplete
            value={location}
            onChange={handleLocationChange}
            onSelect={handleLocationSelect}
            onBlur={handleLocationBlur}
            placeholder="Ort oder Adresse suchen..."
          />
          {locationTouched && errors.location && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.location}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            Telefonnummer
            <span className="text-red-500 ml-1">*</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            value={values.phone}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="+49 123 456789"
            aria-invalid={errors.phone ? "true" : "false"}
            aria-describedby={errors.phone ? "phone-error" : undefined}
            className="w-full px-3 py-3 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent focus:ring-[var(--color-info)]"
          />
          {touched.phone && errors.phone && (
            <p id="phone-error" className="mt-1 text-xs text-red-600" role="alert">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      <div className="pt-4">
        <button
          type="submit"
          className="w-full min-h-[48px] bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] transition-colors"
        >
          Weiter zum Dashboard →
        </button>
      </div>
    </form>
  );
}
