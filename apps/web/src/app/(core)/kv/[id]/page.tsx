import { KvDetailView } from "@/components/kv/KvDetailView";

interface Props {
  params: Promise<{ id: string }>;
}

export const metadata = { title: "KV-Detail – orai" };

export default async function KvDetailPage({ params }: Props) {
  const { id } = await params;
  return <KvDetailView id={id} />;
}
