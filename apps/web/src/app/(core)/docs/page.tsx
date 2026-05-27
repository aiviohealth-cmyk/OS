import { DocumentationEditor } from "@/components/screens/DocumentationEditor";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dokumentation - Pflegekraft",
  description: "Pflege- und Besuchsdokumentation",
};

export default function DocsPage() {
  return (
    <DocumentationEditor patientName="Maria Schmidt" visitId="visit-123" patientId="patient-1" />
  );
}
