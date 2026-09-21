"use client";

import { PhoneOff, AlertTriangle } from "lucide-react";
import { Button } from "@/components/atoms/Button";

interface AlertBannerProps {
  type: "stoerung" | "guthaben";
}

export function AlertBanner({ type }: AlertBannerProps) {
  if (type === "stoerung") {
    return (
      <div className="flex items-start gap-3 p-[16px_20px] rounded-[8px] border border-[#FECACA] bg-[#FEF2F2]">
        <PhoneOff className="w-[18px] h-[18px] text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[#991B1B]">
            +49 221 987 65 43 erreicht Mira nicht
          </p>
          <p className="text-[13px] leading-[1.4] text-[#7F1D1D] mt-0.5">
            Die Weiterleitung an Miras Rufnummer funktioniert nicht. Anrufe gehen aktuell ins Leere.
          </p>
          <div className="flex items-center gap-2 mt-3">
            <Button size="sm" variant="secondary" className="h-[28px] text-[13px]">
              Weiterleitung testen
            </Button>
            <Button size="sm" variant="ghost" className="h-[28px] text-[13px]">
              Support anrufen
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 p-[16px_20px] rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB]">
      <AlertTriangle
        className="w-[18px] h-[18px] text-[#D97706] shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-[#92400E]">
          Guthaben aufgebraucht – Mira ist pausiert
        </p>
        <p className="text-[13px] leading-[1.4] text-[#78350F] mt-0.5">
          Dein Guthaben ist bei 0 €. Neue Anrufe werden nicht mehr angenommen. Bitte lade Guthaben
          auf, damit Mira wieder erreichbar ist.
        </p>
        <div className="flex items-center gap-2 mt-3">
          <Button size="sm" variant="primary" className="h-[28px] text-[13px]">
            Jetzt aufladen
          </Button>
          <Button size="sm" variant="ghost" className="h-[28px] text-[13px]">
            Zahlungsmethode prüfen
          </Button>
        </div>
      </div>
    </div>
  );
}
