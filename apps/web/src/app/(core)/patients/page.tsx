import type { Metadata } from "next";
import { PatientList } from "@/components/screens/PatientList";

export const metadata: Metadata = {
  title: "Stammdaten - Pflegekraft",
  description: "Patientenstammdaten und Verwaltung",
};

export default function PatientsPage() {
  return <PatientList />;
}
