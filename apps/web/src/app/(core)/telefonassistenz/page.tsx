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
import { ContactsList } from "@/components/telefonassistenz/ContactsList";
import { ContactCreateModal } from "@/components/telefonassistenz/ContactCreateModal";
import { ContactDetailsModal } from "@/components/telefonassistenz/ContactDetailsModal";
import { MOCK_CONTACTS } from "@/components/telefonassistenz/contacts-mock-data";
import type { SubNavSegment } from "@/components/telefonassistenz/SubNav";
import type { Contact } from "@/components/telefonassistenz/contacts-types";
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
  const hasStoerung = false;
  const [contacts, setContacts] = useState<Contact[]>(MOCK_CONTACTS);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  return (
    <PageContainer>
      <div
        className="pt-[28px] md:pt-[84px] pb-0 px-[32px] max-md:px-[24px] max-md:pb-[120px] max-sm:px-[16px] max-sm:pb-[100px]"
        style={{ maxWidth: "1184px", margin: "0 auto" }}
      >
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
          <>
            <ContactsList
              contacts={contacts}
              totalCount={contacts.length}
              hasMore={false}
              onCreateContact={() => setShowCreateModal(true)}
              onOpenContact={(contact) => setSelectedContact(contact)}
            />
            <ContactCreateModal
              isOpen={showCreateModal}
              onClose={() => setShowCreateModal(false)}
            />
            {selectedContact && (
              <ContactDetailsModal
                key={selectedContact.id}
                isOpen={true}
                contact={selectedContact}
                onClose={() => setSelectedContact(null)}
                onSaved={(updated) => {
                  setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                }}
                onDeleted={(id) => {
                  setContacts((prev) => prev.filter((c) => c.id !== id));
                }}
              />
            )}
          </>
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
