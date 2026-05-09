// Abrechnung-Precheck Service
// Kassenfähigkeitsprüfung: checks SGB XI/V billing eligibility for confirmed Zusatzleistungen.
// Runs after caregiver confirms ⚡-items on the summary screen.

import {
  type TenantId,
  type createTenantDb,
  contracts,
  patients,
  leistungskomplexe,
  contractLeistungen,
  kostentraeger,
  eq,
  and,
  isNull,
  lte,
  gte,
  or,
} from "@aivio/db";
import type {
  AbrechnungPrecheckRequest,
  AbrechnungPrecheckResult,
  PrecheckItem,
  PrecheckItemStatus,
} from "../schemas/index.js";

// Exported for DI in tests
export type TenantDb = Awaited<ReturnType<typeof createTenantDb>>;

// Billing metadata for each known Zusatzleistung code
interface ZusatzleistungBillingRule {
  sgbType: "XI" | "V" | "documentation_only";
  // Minimum Pflegegrad (numeric, 1–5) for SGB XI billing eligibility
  minPflegeGrad?: number;
  // SGB V always requires a valid Verordnung (prescription) → we cannot confirm this automatically
  requiresVerordnung?: boolean;
  // Suggested LK numbers for billing
  suggestedLkNumbers?: string[];
  // Human-readable base reason for warnings
  warningReason?: string;
}

const BILLING_RULES: Record<string, ZusatzleistungBillingRule> = {
  ZUSATZ_WUNDVERSORGUNG: {
    sgbType: "V",
    requiresVerordnung: true,
    suggestedLkNumbers: ["LK27"],
    warningReason:
      "Wundversorgung fällt unter SGB V (Behandlungspflege). Ärztliche Verordnung erforderlich.",
  },
  ZUSATZ_KOERPERPFLEGE_ERWEITERT: {
    sgbType: "XI",
    minPflegeGrad: 1,
    suggestedLkNumbers: ["LK02"],
  },
  STURZ_DOKUMENTATION: {
    sgbType: "documentation_only",
  },
  SCHMERZ_DOKUMENTATION: {
    sgbType: "documentation_only",
  },
  ZEITUEBERZIEHUNG: {
    sgbType: "documentation_only",
    warningReason:
      "Zeitüberschreitung ist dokumentationspflichtig, aber nicht direkt abrechnungsfähig.",
  },
};

function pflegeGradToNumber(pflegeGrad: string): number {
  const map: Record<string, number> = {
    pg0: 0,
    pg1: 1,
    pg2: 2,
    pg3: 3,
    pg4: 4,
    pg5: 5,
  };
  return map[pflegeGrad] ?? 0;
}

function worstStatus(
  a: PrecheckItemStatus,
  b: PrecheckItemStatus,
): PrecheckItemStatus {
  const rank: Record<PrecheckItemStatus, number> = {
    OK: 0,
    WARNUNG: 1,
    ABGELEHNT: 2,
  };
  return rank[a] >= rank[b] ? a : b;
}

export class AbrechnungPrecheckService {
  /**
   * @param db  Tenant-scoped Drizzle DB instance. Pass in explicitly so callers
   *            (route handlers and tests) control the connection lifecycle.
   */
  async runPrecheck(
    db: TenantDb,
    patientId: string,
    req: AbrechnungPrecheckRequest,
  ): Promise<AbrechnungPrecheckResult> {
    const today = new Date().toISOString().split("T")[0]!;

    // Load patient with Pflegegrad and Kostenträger
    // Note: tenant isolation is enforced by the RLS-scoped DB connection.
    const patient = await db.query.patients.findFirst({
      where: eq(patients.id, patientId),
    });

    if (!patient) {
      throw new Error(`Patient ${patientId} not found`);
    }

    // Load active contract for patient
    const activeContract = await db.query.contracts.findFirst({
      where: and(
        eq(contracts.patientId, patientId),
        eq(contracts.status, "active"),
        isNull(contracts.deletedAt),
      ),
    });

    // Check Kostenträger is active
    const kt = activeContract
      ? await db.query.kostentraeger.findFirst({
          where: eq(kostentraeger.id, activeContract.kostentraegerId),
        })
      : null;

    const kostentraegerActive = kt?.active === true;
    const pflegeGradNum = pflegeGradToNumber(patient.pflegeGrad);

    const items: PrecheckItem[] = [];

    for (const zusatz of req.zusatzleistungen) {
      const rule = BILLING_RULES[zusatz.code];

      if (!rule) {
        items.push({
          code: zusatz.code,
          description: zusatz.description,
          status: "WARNUNG",
          reason:
            "Unbekannter Zusatzleistungs-Code — manuelle Prüfung erforderlich.",
        });
        continue;
      }

      let item: PrecheckItem;

      switch (rule.sgbType) {
        case "documentation_only":
          item = {
            code: zusatz.code,
            description: zusatz.description,
            status: "OK",
            reason:
              rule.warningReason ??
              "Dokumentationspflicht erfüllt — keine direkte Abrechnung.",
            sgbType: "documentation_only",
          };
          break;

        case "XI": {
          // SGB XI: patient needs valid Pflegegrad and active Kostenträger
          if (pflegeGradNum === 0) {
            item = {
              code: zusatz.code,
              description: zusatz.description,
              status: "ABGELEHNT",
              reason:
                "Patient hat keinen gültigen Pflegegrad (pg0). SGB XI Abrechnung nicht möglich.",
              sgbType: "XI",
              suggestedLkNumbers: rule.suggestedLkNumbers,
            };
          } else if (rule.minPflegeGrad && pflegeGradNum < rule.minPflegeGrad) {
            item = {
              code: zusatz.code,
              description: zusatz.description,
              status: "ABGELEHNT",
              reason: `Pflegegrad ${patient.pflegeGrad} nicht ausreichend (Minimum: PG${rule.minPflegeGrad}).`,
              sgbType: "XI",
              suggestedLkNumbers: rule.suggestedLkNumbers,
            };
          } else if (!activeContract) {
            item = {
              code: zusatz.code,
              description: zusatz.description,
              status: "WARNUNG",
              reason:
                "Kein aktiver Pflegevertrag gefunden. Abrechnung vor Einreichung prüfen.",
              sgbType: "XI",
              suggestedLkNumbers: rule.suggestedLkNumbers,
            };
          } else if (!kostentraegerActive) {
            item = {
              code: zusatz.code,
              description: zusatz.description,
              status: "WARNUNG",
              reason:
                "Kostenträger nicht aktiv. Abrechnung vor Einreichung mit Kasse klären.",
              sgbType: "XI",
              suggestedLkNumbers: rule.suggestedLkNumbers,
            };
          } else {
            // Check if LK exists in catalog for today's date
            const lkValid = rule.suggestedLkNumbers?.length
              ? await this.checkLkValid(
                  db as any,
                  rule.suggestedLkNumbers,
                  today,
                )
              : true;

            item = {
              code: zusatz.code,
              description: zusatz.description,
              status: lkValid ? "OK" : "WARNUNG",
              reason: lkValid
                ? "SGB XI Abrechnung möglich (Pflegegrad und Kostenträger geprüft)."
                : "LK-Preis für aktuellen Zeitraum nicht hinterlegt. Bitte Kassenabrechnungsvereinbarung prüfen.",
              sgbType: "XI",
              suggestedLkNumbers: rule.suggestedLkNumbers,
            };
          }
          break;
        }

        case "V":
          // SGB V always requires Verordnung — we cannot verify this automatically
          item = {
            code: zusatz.code,
            description: zusatz.description,
            status: "WARNUNG",
            reason:
              rule.warningReason ??
              "SGB V Leistung: Ärztliche Verordnung und KV-Genehmigung erforderlich. " +
                "Einreichung nur nach Vorlage der Verordnung.",
            sgbType: "V",
            suggestedLkNumbers: rule.suggestedLkNumbers,
          };
          break;
      }

      items.push(item!);
    }

    const overallStatus = items.reduce<PrecheckItemStatus>(
      (acc, item) => worstStatus(acc, item.status),
      "OK",
    );

    // MDK-compliant if no ABGELEHNT items exist
    const mdkCompliant = !items.some((i) => i.status === "ABGELEHNT");

    return {
      overallStatus,
      items,
      checkedAt: new Date().toISOString(),
      mdkCompliant,
    };
  }

  private async checkLkValid(
    db: Awaited<ReturnType<typeof createTenantDb>>,
    lkNumbers: string[],
    today: string,
  ): Promise<boolean> {
    for (const lkNumber of lkNumbers) {
      const found = await db
        .select({ id: leistungskomplexe.id })
        .from(leistungskomplexe)
        .where(
          and(
            eq(leistungskomplexe.lkNumber, lkNumber),
            lte(leistungskomplexe.validFrom, today),
            or(
              isNull(leistungskomplexe.validUntil),
              gte(leistungskomplexe.validUntil, today),
            ),
          ),
        )
        .limit(1);
      if (found.length > 0) return true;
    }
    return false;
  }
}
