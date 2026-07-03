"use client";

import * as React from "react";
import { Euro, Eye, EyeOff } from "lucide-react";
import { ReadonlySectionCard, ProfileField } from "./SectionCard";
import type { ProfileStaff } from "@/lib/api/profile-staff";

interface Props {
  staff: ProfileStaff | null;
  loading: boolean;
}

const TAX_CLASS_LABELS: Record<number, string> = {
  1: "Steuerklasse I",
  2: "Steuerklasse II",
  3: "Steuerklasse III",
  4: "Steuerklasse IV",
  5: "Steuerklasse V",
  6: "Steuerklasse VI",
};

function maskIban(iban: string | null | undefined): string {
  if (!iban) return "—";
  if (iban.length < 4) return "****";
  const country = iban.substring(0, 2);
  const lastTwo = iban.substring(iban.length - 2);
  return `${country}** **** **** **** **${lastTwo}`;
}

function maskTaxId(taxId: string | null | undefined): string {
  if (!taxId) return "—";
  return taxId.replace(/./g, "*");
}

function maskSocialSecurity(svn: string | null | undefined): string {
  if (!svn) return "—";
  return svn.replace(/./g, "*");
}

export function LohndatenSection({ staff, loading }: Props) {
  const [taxIdVisible, setTaxIdVisible] = React.useState(false);
  const taxIdTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  function showTaxId() {
    setTaxIdVisible(true);
    if (taxIdTimerRef.current) clearTimeout(taxIdTimerRef.current);
    taxIdTimerRef.current = setTimeout(() => {
      setTaxIdVisible(false);
    }, 60000);
  }

  function hideTaxId() {
    setTaxIdVisible(false);
    if (taxIdTimerRef.current) clearTimeout(taxIdTimerRef.current);
  }

  React.useEffect(() => {
    return () => {
      if (taxIdTimerRef.current) clearTimeout(taxIdTimerRef.current);
    };
  }, []);

  if (loading && !staff) {
    return (
      <ReadonlySectionCard
        title="Lohndaten"
        icon={<Euro className="w-5 h-5" aria-hidden="true" />}
        hint="Für Änderungen wenden Sie sich bitte an Ihre Geschäftsführung."
      >
        <p className="text-sm text-gray-400">Laden…</p>
      </ReadonlySectionCard>
    );
  }

  return (
    <ReadonlySectionCard
      title="Lohndaten"
      icon={<Euro className="w-5 h-5" aria-hidden="true" />}
      hint="Für Änderungen wenden Sie sich bitte an Ihre Geschäftsführung."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <ProfileField
            label="Steuer-ID"
            value={
              <div className="flex items-center gap-2">
                <span className="font-mono">
                  {taxIdVisible ? staff?.taxId || "—" : maskTaxId(staff?.taxId)}
                </span>
                <button
                  type="button"
                  onClick={taxIdVisible ? hideTaxId : showTaxId}
                  className="inline-flex items-center gap-1 text-xs text-[var(--color-info)] hover:underline min-h-[24px]"
                  aria-label={taxIdVisible ? "Steuer-ID ausblenden" : "Steuer-ID anzeigen"}
                >
                  {taxIdVisible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      Ausblenden
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      Anzeigen
                    </>
                  )}
                </button>
              </div>
            }
          />
          <ProfileField
            label="SV-Nummer"
            value={
              <span className="font-mono">{maskSocialSecurity(staff?.socialSecurityNumber)}</span>
            }
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <ProfileField
            label="IBAN"
            value={<span className="font-mono">{maskIban(staff?.iban)}</span>}
          />
          <ProfileField
            label="BIC"
            value={<span className="font-mono">{staff?.bic || "—"}</span>}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <ProfileField
            label="Steuerklasse"
            value={
              staff?.taxClass != null
                ? TAX_CLASS_LABELS[Number(staff.taxClass)] || `Steuerklasse ${staff.taxClass}`
                : "—"
            }
          />
          <ProfileField label="Religionszugehörigkeit" value={staff?.religiousAffiliation || "—"} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <ProfileField label="Krankenkasse" value={staff?.healthInsurance || "—"} />
          <ProfileField label="Kostenstelle" value={staff?.costCenter || "—"} />
        </div>
      </div>
    </ReadonlySectionCard>
  );
}
