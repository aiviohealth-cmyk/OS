"use client";

import { useState } from "react";
import { StatusToggle } from "./StatusToggle";
import { AiHintCard } from "./AiHintCard";
import { SetupProgressCard } from "./SetupProgressCard";
import { KpiHeroPanel } from "./KpiHeroPanel";
import { OpenTicketsTable } from "./OpenTicketsTable";
import { ActivityLog } from "./ActivityLog";

interface TelefonassistenzUebersichtProps {
  showHeader?: boolean;
}

export function TelefonassistenzUebersicht({
  showHeader = true,
}: TelefonassistenzUebersichtProps = {}) {
  const [isActive, setIsActive] = useState(true);

  const content = (
    <>
      {/* AI Hint Cards */}
      <div className="mt-5 flex flex-col gap-3">
        <AiHintCard
          variant="questions"
          title="3 Fragen konnte Mira diese Woche nicht beantworten"
          ctaLabel="Offene Fragen ansehen"
          onCta={() => {}}
          onDismiss={() => {}}
        />
        <AiHintCard
          variant="whatsapp"
          title="WhatsApp-Verbindung ausstehend"
          ctaLabel="Jetzt verbinden"
          onCta={() => {}}
          onDismiss={() => {}}
        />
      </div>

      {/* Setup Progress Card */}
      <SetupProgressCard className="mt-5" />

      {/* KPI Hero Panel */}
      <KpiHeroPanel className="mt-5" />

      {/* Desktop: Split View */}
      <div className="mt-5 max-lg:hidden">
        <SplitViewDesktop />
      </div>

      {/* Mobile/Tablet: Stacked */}
      <div className="mt-5 lg:hidden flex flex-col gap-5">
        <OpenTicketsTable />
        <ActivityLog />
      </div>
    </>
  );

  if (!showHeader) {
    return content;
  }

  return (
    <div className="mx-auto w-full max-w-[1184px] px-8 max-md:px-4 pb-8 pt-7 max-md:pt-5">
      {/* Header */}
      <div className="flex items-center gap-4">
        <h1 className="text-[24px] font-semibold tracking-[-0.01em] text-[--text-primary]">
          Telefonassistenz
        </h1>
        <StatusToggle checked={isActive} onCheckedChange={setIsActive} />
      </div>
      {content}
    </div>
  );
}

function SplitViewDesktop() {
  return (
    <div className="grid grid-cols-[1fr_440px] gap-4">
      <OpenTicketsTable />
      <ActivityLog />
    </div>
  );
}
