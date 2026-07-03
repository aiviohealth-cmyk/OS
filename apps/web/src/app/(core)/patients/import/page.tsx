import type { Metadata } from "next";
import { ImportWizard } from "@/components/import/ImportWizard";

export const metadata: Metadata = {
  title: "Patienten importieren - AIvio",
  description: "CSV/XLS-Import für Patientenstammdaten",
};

export default function PatientsImportPage() {
  return <ImportWizard entityType="patients" />;
}
