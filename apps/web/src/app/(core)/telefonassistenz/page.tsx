"use client";

import { useState } from "react";
import { Ticket, Users } from "lucide-react";
import { PageContainer } from "@/components/ui/PageContainer";
import { StatusToggle } from "@/components/telefonassistenz/StatusToggle";
import { SubNav } from "@/components/telefonassistenz/SubNav";
import { AlertBanner } from "@/components/telefonassistenz/AlertBanner";
import { TelephoneEmptyState } from "@/components/telefonassistenz/TelephoneEmptyState";
import {
  TelephoneToastContainer,
  showTelephoneToast,
} from "@/components/telefonassistenz/TelephoneToast";
import { AiCard } from "@/components/telefonassistenz/AiCard";
import { EinrichtungsStepper } from "@/components/telefonassistenz/EinrichtungsStepper";
import { BilanzPanel } from "@/components/telefonassistenz/BilanzPanel";
import { OffeneTickets } from "@/components/telefonassistenz/OffeneTickets";
import { Aktivitaetslog } from "@/components/telefonassistenz/Aktivitaetslog";
import type { SubNavSegment } from "@/components/telefonassistenz/SubNav";
import { useAuth } from "@/hooks/useAuth";
import { resolveRoleShortcode } from "@/components/ui/RechteprofilBadge";

const SEGMENTS: SubNavSegment[] = [
  { id: "overview", label: "Übersicht" },
  { id: "tickets", label: "Tickets", count: 12 },
  { id: "contacts", label: "Kontakte" },
  { id: "knowledge", label: "Wissensdatenbank" },
  { id: "settings", label: "Einstellungen" },
];

export default function TelefonassistenzPage() {
  const { user } = useAuth();
  const roleShortcode = user?.roleShortcode ?? (user ? resolveRoleShortcode(user.role) : undefined);
  const [activeTab, setActiveTab] = useState("overview");
  const [telephoneActive, setTelephoneActive] = useState(true);
  const hasStoerung = true;

  return (
    <PageContainer>
      <div className="pt-[28px] md:pt-[84px] pb-0 px-[32px] max-md:px-[24px] max-md:pb-[120px] max-sm:px-[16px] max-sm:pb-[100px]">
        <div className="flex items-center gap-[14px] mb-4">
          <h1 className="text-[24px] font-semibold tracking-[-.01em] text-[#0A0A0F] m-0">
            Telefonassistenz
          </h1>
          <StatusToggle checked={telephoneActive} onCheckedChange={setTelephoneActive} />
        </div>

        <SubNav
          segments={SEGMENTS}
          active={activeTab}
          onSelect={setActiveTab}
          role={roleShortcode}
        />

        {activeTab === "overview" && (
          <>
            <div className="flex flex-col gap-3 mt-4">
              {hasStoerung && <AlertBanner type="stoerung" />}
            </div>

            <div className="mt-[20px] flex flex-col gap-[12px]">
              <AiCard
                title="3 Fragen konnte Mira diese Woche nicht beantworten."
                description='Am häufigsten: "Bieten Sie auch Tagespflege an?" (4×). Ein Eintrag in der Wissensdatenbank würde die Frage künftig direkt klären.'
                ctaLabel="Offene Fragen ansehen"
                onCtaClick={() => {}}
                onDismiss={() => {}}
              />
              <AiCard
                title="WhatsApp ist noch nicht verbunden."
                description="14 Anrufer:innen haben diese Woche nach einer Rückmeldung per WhatsApp gefragt."
                ctaLabel="Jetzt verbinden"
                onCtaClick={() => {}}
                onDismiss={() => {}}
              />
            </div>

            <div className="mt-[16px]">
              <EinrichtungsStepper />
            </div>

            <div className="mt-[16px]">
              <BilanzPanel />
            </div>

            <div className="mt-[16px] grid grid-cols-[1fr_440px] max-lg:grid-cols-1 gap-[16px] items-stretch">
              <OffeneTickets />
              <Aktivitaetslog />
            </div>
          </>
        )}

        {activeTab === "tickets" && (
          <div className="mt-6">
            <TelephoneEmptyState
              icon={Ticket}
              title="Noch kein Anruf"
              description="Sobald Anrufe eingehen oder du ein Ticket anlegst, erscheint die Übersicht hier."
              primaryAction={{
                label: "Aufgabe für Mira anlegen",
                onClick: () =>
                  showTelephoneToast({
                    message:
                      "Ticket angelegt. Mira ruft die Apotheke am Ring heute bis 17:00 Uhr an.",
                    type: "folgeschritt",
                    action: { label: "Öffnen", onClick: () => {} },
                  }),
              }}
              secondaryAction={{
                label: "Testanruf: +49 221 987 65 43",
                onClick: () => {},
                variant: "secondary",
              }}
            />
          </div>
        )}

        {activeTab === "contacts" && (
          <div className="mt-6">
            <TelephoneEmptyState
              icon={Users}
              title="Noch niemand angerufen"
              description="Deine Kontakte erscheinen hier automatisch, sobald Mira den ersten Anruf annimmt."
              primaryAction={{
                label: "CSV importieren",
                onClick: () => {},
                variant: "secondary",
              }}
              secondaryAction={{
                label: "Mira einpflegen lassen",
                onClick: () =>
                  showTelephoneToast({
                    message:
                      "Mira pflegt die Kontakte ein. Du bekommst eine Benachrichtigung, sobald sie fertig ist.",
                    type: "folgeschritt",
                  }),
                variant: "primary",
              }}
            />
          </div>
        )}

        {(activeTab === "knowledge" || activeTab === "settings") && (
          <div className="mt-6 text-center text-[#6B7280] text-[13px]">
            {activeTab === "knowledge" ? "Wissensdatenbank" : "Einstellungen"} — coming soon.
          </div>
        )}
      </div>

      <TelephoneToastContainer />
    </PageContainer>
  );
}
