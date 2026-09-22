"use client";

import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { useKIAssistant } from "./KIAssistantContext";

export function AiFab() {
  const { openAssistant } = useKIAssistant();

  return (
    <div className="hidden md:block">
      <div className="fixed bottom-6 right-6 z-50">
        <AtmenderRing size="lg" onClick={openAssistant} />
      </div>
    </div>
  );
}
