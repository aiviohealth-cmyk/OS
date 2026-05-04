import { LeistungsnachweisDetailView } from "@/components/kv/LeistungsnachweisDetailView";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata = { title: "Leistungsnachweis – aivio" };

export default async function LeistungsnachweisDetailPage({ params }: Props) {
  const { id } = await params;
  return <LeistungsnachweisDetailView id={id} />;
}
