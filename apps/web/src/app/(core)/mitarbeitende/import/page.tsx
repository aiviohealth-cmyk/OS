import type { Metadata } from "next";
import { ImportWizard } from "@/components/import/ImportWizard";

export const metadata: Metadata = {
  title: "Mitarbeitende importieren - AIvio",
  description: "CSV/XLS-Import für Mitarbeitendenstammdaten",
};

export default function StaffImportPage() {
  return <ImportWizard entityType="staff" />;
}
