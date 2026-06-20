"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MitarbeitendeRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/settings/mein-pflegedienst?tab=mitarbeiter");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-gray-600">Weiterleitung zum Mitarbeiter-Tab...</p>
    </div>
  );
}
