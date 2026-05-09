import type { Metadata } from "next";
import { DocumentationEditor } from "@/components/screens/DocumentationEditor";
<<<<<<< HEAD
import { Breadcrumb } from "@/components/molecules/Breadcrumb";
import { FeatureOverlayTrigger } from "@/components/molecules/FeatureOverlayTrigger";
=======
>>>>>>> develop

export const metadata: Metadata = {
  title: "Dokumentation - Pflegekraft",
  description: "Pflege- und Besuchsdokumentation",
};

export default function DocsPage() {
  return (
<<<<<<< HEAD
    <>
      <FeatureOverlayTrigger
        id="demo-doku"
        title="Pflegedokumentation"
        body="Dokumentieren Sie Besuche per Sprache oder Formular, offline-fähig auch ohne Netz. Alle Einträge werden automatisch mit dem Server synchronisiert."
        ctaLabel="Mehr erfahren"
        ctaHref="/onboarding"
      />
      <div className="bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 px-4 py-2">
        <Breadcrumb items={[{ label: "Startseite", href: "/" }, { label: "Dokumentation" }]} />
      </div>
      <DocumentationEditor patientName="Maria Schmidt" visitId="visit-123" patientId="patient-1" />
    </>
=======
    <DocumentationEditor patientName="Maria Schmidt" visitId="visit-123" patientId="patient-1" />
>>>>>>> develop
  );
}
