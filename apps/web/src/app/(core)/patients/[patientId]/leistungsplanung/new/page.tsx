import type { Metadata } from "next";
import { CarePlanNewScreen } from "@/components/leistungsplanung/screens/CarePlanNewScreen";

export const metadata: Metadata = {
  title: "Neuer Leistungsplan – aivio",
};

interface Props {
  params: Promise<{ patientId: string }>;
}

export default async function CarePlanNewPage({ params }: Props) {
  const { patientId } = await params;
  return <CarePlanNewScreen patientId={patientId} />;
}
