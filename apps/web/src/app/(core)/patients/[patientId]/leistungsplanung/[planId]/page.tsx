import type { Metadata } from "next";
import { CarePlanDetailScreen } from "@/components/leistungsplanung/screens/CarePlanDetailScreen";

export const metadata: Metadata = {
  title: "Leistungsplan – aivio",
};

interface Props {
  params: Promise<{ patientId: string; planId: string }>;
}

export default async function CarePlanDetailPage({ params }: Props) {
  const { patientId, planId } = await params;
  return <CarePlanDetailScreen patientId={patientId} planId={planId} />;
}
