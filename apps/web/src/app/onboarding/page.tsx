import type { Metadata } from "next";
import { Suspense } from "react";
import OnboardingWizard from "./OnboardingWizard";

export const metadata: Metadata = {
  title: "Willkommen – Aivio Health",
};

export default function OnboardingPage() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-8">
      <Suspense>
        <OnboardingWizard />
      </Suspense>
    </main>
  );
}
