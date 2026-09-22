"use client";

import { useRouter } from "next/navigation";
import { SubNav } from "@/components/telefonassistenz/SubNav";

const SEGMENTS = [
  { id: "overview", label: "Übersicht" },
  { id: "tickets", label: "Tickets", count: 12 },
  { id: "contacts", label: "Kontakte" },
  { id: "settings", label: "Einstellungen" },
];

interface TicketSubNavProps {
  active: string;
}

export function TicketSubNav({ active }: TicketSubNavProps) {
  const router = useRouter();

  return (
    <SubNav
      segments={SEGMENTS}
      active={active}
      onSelect={(id) => {
        if (id === "contacts") {
          router.push("/telefonassistenz/kontakte");
        } else if (id === "overview") {
          router.push("/telefonassistenz");
        } else if (id === "settings") {
          router.push("/telefonassistenz/einstellungen");
        }
      }}
    />
  );
}
