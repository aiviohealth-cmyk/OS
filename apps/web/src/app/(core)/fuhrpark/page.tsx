"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function FuhrparkRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/settings/mein-pflegedienst?tab=fuhrpark");
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-gray-600">Weiterleitung zum Fuhrpark-Tab...</p>
    </div>
  );
}
