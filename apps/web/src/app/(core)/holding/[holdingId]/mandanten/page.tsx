"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

export default function HoldingMandantenPage() {
  const params = useParams();
  const router = useRouter();
  const holdingId = params.holdingId as string;

  // biome-ignore lint/correctness/useExhaustiveDependencies: router is stable, holdingId triggers redirect
  useEffect(() => {
    router.replace("/mandanten");
  }, [holdingId]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
