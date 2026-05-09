"use client";

import { use } from "react";
import { PflegevertragForm } from "@/components/kv/PflegevertragForm";
import { getEstimate } from "@/lib/api/kv";
import { useEffect, useState } from "react";

interface Props {
  params: Promise<{ id: string }>;
}

function VertragFromKvPage({ estimateId }: { estimateId: string }) {
  const [estimateNumber, setEstimateNumber] = useState<string>("");

  useEffect(() => {
    getEstimate(estimateId)
      .then((e) => setEstimateNumber(e.estimateNumber))
      .catch(() => setEstimateNumber(estimateId.slice(0, 8)));
  }, [estimateId]);

  return (
    <PflegevertragForm
      estimateId={estimateId}
      estimateNumber={estimateNumber || "…"}
    />
  );
}

export default function KvVertragPage({ params }: Props) {
  const { id } = use(params);
  return <VertragFromKvPage estimateId={id} />;
}
