import type { Metadata } from "next";
import { LeistungsplanungOverview } from "@/components/leistungsplanung/screens/LeistungsplanungOverview";

export const metadata: Metadata = {
  title: "Leistungsplanung – aivio",
  description: "Übersicht der Leistungspläne und Pflegebudgets",
};

interface Props {
  params: Promise<{ patientId: string }>;
}

export default async function LeistungsplanungPage({ params }: Props) {
  const { patientId } = await params;
  return <LeistungsplanungOverview patientId={patientId} />;
}
