import { PatientList } from "@/components/screens/PatientList";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Stammdaten - Pflegekraft",
  description: "Patientenstammdaten und Verwaltung",
};

export default function PatientsPage() {
  return <PatientList />;
}
