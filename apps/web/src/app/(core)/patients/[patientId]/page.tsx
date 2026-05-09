import type { Metadata } from "next";
import { PatientDetail } from "@/components/screens/PatientDetail";

export const metadata: Metadata = {
  title: "Klient – aivio",
  description: "Klienten-Stammdaten und Versorgungsdetails",
};

interface Props {
  params: Promise<{ patientId: string }>;
}

export default async function PatientDetailPage({ params }: Props) {
  const { patientId } = await params;
  return <PatientDetail patientId={patientId} />;
}
