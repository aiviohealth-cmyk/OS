import { PflegevertragDetailView } from "@/components/kv/PflegevertragDetailView";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata = { title: "Pflegevertrag – aivio" };

export default async function VertragDetailPage({ params }: Props) {
  const { id } = await params;
  return <PflegevertragDetailView id={id} />;
}
