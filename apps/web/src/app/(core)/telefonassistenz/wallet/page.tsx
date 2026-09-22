"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import { WalletUebersicht } from "@/components/telefonassistenz/WalletUebersicht";
import { PageContainer } from "@/components/ui/PageContainer";
import {
  TopUpDialog,
  AutoTopUpDialog,
  PaymentMethodDialog,
  PaymentErrorDialog,
  TarifwechselModal,
  ShareRecommendationModal,
} from "@/components/billing/modals";

export default function WalletPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isGeschaeftsfuehrung = user?.role === ROLES.GF;

  const [showAufladen, setShowAufladen] = useState(false);
  const [showAutoAufladung, setShowAutoAufladung] = useState(false);
  const [showZahlungsmethode, setShowZahlungsmethode] = useState(false);
  const [showPaymentError, setShowPaymentError] = useState(false);
  const [showVerlauf, setShowVerlauf] = useState(false);
  const [showRechnungen, setShowRechnungen] = useState(false);
  const [showTarifwechsel, setShowTarifwechsel] = useState(false);
  const [showEmpfehlung, setShowEmpfehlung] = useState(false);

  if (!isGeschaeftsfuehrung) {
    return (
      <PageContainer>
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-[15px] text-[#6B7280]">
            Kein Zugriff. Die Wallet-Funktion steht nur der Geschäftsführung zur Verfügung.
          </p>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="pt-[28px] md:pt-[84px] pb-0 px-[32px] max-md:px-[24px] max-md:pb-[120px] max-sm:px-[16px] max-sm:pb-[100px]">
        {/* Back */}
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-[6px] text-[13px] text-[#6B7280] hover:text-[#0A0A0F] transition-colors mb-[20px]"
        >
          <ArrowLeft className="w-[14px] h-[14px]" aria-hidden="true" />
          Zurück
        </button>

        <h1 className="text-[24px] font-semibold tracking-[-.01em] text-[#0A0A0F] mb-[20px]">
          Wallet & Guthaben
        </h1>

        <WalletUebersicht
          onAufladenOpen={() => setShowAufladen(true)}
          onZahlungsmethodeOpen={() => setShowZahlungsmethode(true)}
          onVerlaufOpen={() => setShowVerlauf(true)}
          onRechnungenOpen={() => setShowRechnungen(true)}
          onTarifwechselOpen={() => setShowTarifwechsel(true)}
          onEmpfehlungTeilenOpen={() => setShowEmpfehlung(true)}
        />
      </div>

      <TopUpDialog open={showAufladen} onClose={() => setShowAufladen(false)} />
      <AutoTopUpDialog open={showAutoAufladung} onClose={() => setShowAutoAufladung(false)} />
      <PaymentMethodDialog
        open={showZahlungsmethode}
        onClose={() => setShowZahlungsmethode(false)}
      />
      <PaymentErrorDialog open={showPaymentError} onClose={() => setShowPaymentError(false)} />
      <TarifwechselModal open={showTarifwechsel} onClose={() => setShowTarifwechsel(false)} />
      <ShareRecommendationModal open={showEmpfehlung} onClose={() => setShowEmpfehlung(false)} />
    </PageContainer>
  );
}
