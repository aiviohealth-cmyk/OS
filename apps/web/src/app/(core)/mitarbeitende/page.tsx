"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MitarbeitendeRedirect() {
  const router = useRouter();

  // Redirect removed as /standorte/nutzerverwaltung route is deleted per GRAAAAAA-9015
  // useEffect(() => {
  //   router.replace("/standorte/nutzerverwaltung");
  // }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-gray-600">Weiterleitung zur Nutzerverwaltung...</p>
    </div>
  );
}
