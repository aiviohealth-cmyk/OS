import type { Metadata } from "next";
import { Suspense } from "react";
import SetupWizard from "./SetupWizard";

export const metadata: Metadata = {
  title: "Einrichtungsassistent – Aivio Health",
};

export default function SetupPage() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-start justify-center py-8 px-4">
      <Suspense>
        <SetupWizard />
      </Suspense>
    </main>
  );
}
