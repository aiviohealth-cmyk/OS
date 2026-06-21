"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MitarbeitendeRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/standorte/nutzerverwaltung");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-gray-600">Weiterleitung zur Nutzerverwaltung...</p>
    </div>
  );
}
