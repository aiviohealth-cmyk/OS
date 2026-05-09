import type { Metadata } from "next";
import { FreigabeScreen } from "@/components/leistungsplanung/screens/FreigabeScreen";

export const metadata: Metadata = {
  title: "Freigabe – aivio",
};

interface Props {
  params: Promise<{ patientId: string; planId: string }>;
}

export default async function FreigabePage({ params }: Props) {
  const { patientId, planId } = await params;
  return <FreigabeScreen patientId={patientId} planId={planId} />;
}
