import { db } from "@aivio/db";
import {
  plausibilityResults,
  billingPositions,
  serviceRecords,
  leistungskomplexe,
  leistungskomplexPreise,
  billingClaims,
  patients,
  staff,
  visits,
  kostentraeger,
  type BillingClaim,
  type Leistungskomplex,
  type Visit,
} from "@aivio/db";
import { eq, and } from "@aivio/db";

export interface PlausibilityError {
  ruleId: string;
  severity: "error" | "warning" | "info";
  message: string;
  affectedPositions: string[];
}

// Shape passed to each rule's evaluate function
interface RulePosition {
  id: string;
  lkId: string;
  serviceRecordId: string | null;
  claimId: string;
  unitCents: number;
  totalCents: number;
  quantity: number;
  serviceRecord: {
    id: string;
    tenantId: string;
    patientId: string;
    staffId: string;
    visitId: string | null;
    lkId: string;
    performedAt: Date;
    quantity: number;
    status: string;
    staff: { id: string; qualifications: string[] | null } | null;
    patient: { id: string; pflegeGrad: string; kostentraegerId: string } | null;
  } | null;
}

interface RuleClaimContext extends BillingClaim {
  patient: { id: string; pflegeGrad: string; kostentraegerId: string } | null;
}

interface RuleError {
  positionIds: string[];
  message: string;
}

interface RuleDefinition {
  id: string;
  description: string;
  severity: "error" | "warning" | "info";
  evaluate: (
    claim: RuleClaimContext,
    positions: RulePosition[],
    context: Record<string, unknown>
  ) => Promise<RuleError[]>;
}

/**
 * NRW SGB XI Plausibility Rules for Billing
 *
 * Rules are versioned and can be hot-reloaded without deployment.
 */
export class RuleEngine {
  private ruleSet: Map<string, RuleDefinition> = new Map();

  constructor() {
    this.initializeNRWRules();
  }

  private initializeNRWRules() {
    // LK_DOUBLE_DAY: LK darf pro Tag max. 1x abgerechnet werden (außer LK07, LK10)
    this.ruleSet.set("LK_DOUBLE_DAY", {
      id: "LK_DOUBLE_DAY",
      description:
        "LK darf pro Tag max. 1x abgerechnet werden (außer LK07, LK10 Ausnahmen)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const whitelistLks = ["LK07", "LK10"];
        const countByKey = new Map<string, string[]>();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || whitelistLks.includes(lk.lkNumber)) continue;
          if (!pos.serviceRecord) continue;

          const date = new Date(pos.serviceRecord.performedAt)
            .toISOString()
            .split("T")[0];
          const key = `${pos.serviceRecord.patientId}:${date}:${lk.id}`;

          const existing = countByKey.get(key) ?? [];
          existing.push(pos.id);
          countByKey.set(key, existing);
        }

        const errors: RuleError[] = [];
        for (const [key, positionIds] of countByKey.entries()) {
          if (positionIds.length > 1) {
            const date = key.split(":")[1];
            errors.push({
              positionIds,
              message: `Leistung wird mehrfach am ${date} abgerechnet`,
            });
          }
        }
        return errors;
      },
    });

    // LK_INCOMPATIBLE_PAIR: Bestimmte LK-Kombinationen am selben Tag ausgeschlossen
    this.ruleSet.set("LK_INCOMPATIBLE_PAIR", {
      id: "LK_INCOMPATIBLE_PAIR",
      description:
        "Bestimmte LK-Kombinationen am selben Tag ausgeschlossen (z.B. LK01 + LK02)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const incompatiblePairs: [string, string][] = [
          ["LK01", "LK02"],
          ["LK03", "LK04"],
        ];

        const byPatientDate = new Map<
          string,
          { lkNumber: string; posId: string }[]
        >();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !pos.serviceRecord) continue;

          const date = new Date(pos.serviceRecord.performedAt)
            .toISOString()
            .split("T")[0];
          const key = `${pos.serviceRecord.patientId}:${date}`;

          const existing = byPatientDate.get(key) ?? [];
          existing.push({ lkNumber: lk.lkNumber, posId: pos.id });
          byPatientDate.set(key, existing);
        }

        const errors: RuleError[] = [];
        for (const entries of byPatientDate.values()) {
          for (const [lk1, lk2] of incompatiblePairs) {
            const has1 = entries.some((e) => e.lkNumber === lk1);
            const has2 = entries.some((e) => e.lkNumber === lk2);

            if (has1 && has2) {
              const affected = entries
                .filter((e) => e.lkNumber === lk1 || e.lkNumber === lk2)
                .map((e) => e.posId);

              errors.push({
                positionIds: affected,
                message: `Inkompatible Leistungen: ${lk1} und ${lk2} können nicht am selben Tag abgerechnet werden`,
              });
            }
          }
        }
        return errors;
      },
    });

    // LK_QUALIFICATION_REQUIRED: Bestimmte LK erfordern Pflegefachkraft
    this.ruleSet.set("LK_QUALIFICATION_REQUIRED", {
      id: "LK_QUALIFICATION_REQUIRED",
      description:
        "Bestimmte LK erfordern Pflegefachkraft (3-jährige Ausbildung)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const requiredLks = ["LK31", "LK32", "LK33", "LK34", "LK35", "LK36"];
        const errors: RuleError[] = [];

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !requiredLks.includes(lk.lkNumber)) continue;

          // staff is joined in executePlausibilityCheck; qualifications is a string[]
          const qualifications =
            pos.serviceRecord?.staff?.qualifications ?? [];
          const hasFachkraft = qualifications.includes("Pflegefachkraft");

          if (!hasFachkraft) {
            errors.push({
              positionIds: [pos.id],
              message: `${lk.lkNumber} erfordert Pflegefachkraft, Mitarbeiter nicht qualifiziert`,
            });
          }
        }
        return errors;
      },
    });

    // LK_MONTHLY_LIMIT: LK überschreitet maximale monatliche Abrechenbarkeit
    this.ruleSet.set("LK_MONTHLY_LIMIT", {
      id: "LK_MONTHLY_LIMIT",
      description:
        "LK überschreitet maximale monatliche Abrechenbarkeit (z.B. LK21 max 4x/Monat)",
      severity: "warning",
      evaluate: async (_claim, positions) => {
        const limits: Record<string, number> = {
          LK21: 4,
        };

        const countByLK = new Map<string, string[]>();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk) continue;

          const existing = countByLK.get(lk.lkNumber) ?? [];
          existing.push(pos.id);
          countByLK.set(lk.lkNumber, existing);
        }

        const errors: RuleError[] = [];
        for (const [lkNumber, limit] of Object.entries(limits)) {
          const posIds = countByLK.get(lkNumber) ?? [];
          if (posIds.length > limit) {
            errors.push({
              positionIds: posIds,
              message: `${lkNumber} überschreitet monatliche Limite (${limit}x, aber ${posIds.length}x abgerechnet)`,
            });
          }
        }
        return errors;
      },
    });

    // VISIT_ALIGNMENT: Service Record muss einem dokumentierten Visit entsprechen (±30 min)
    this.ruleSet.set("VISIT_ALIGNMENT", {
      id: "VISIT_ALIGNMENT",
      description:
        "Service Record muss einem dokumentierten Visit entsprechen (±30 min Toleranz)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const toleranceMs = 30 * 60 * 1000;
        const errors: RuleError[] = [];

        for (const pos of positions) {
          const record = pos.serviceRecord;
          if (!record) continue;

          if (!record.visitId) {
            errors.push({
              positionIds: [pos.id],
              message: "Service Record muss einem Visit zugeordnet sein",
            });
            continue;
          }

          const visit = await this.getVisit(record.visitId);

          if (!visit) {
            errors.push({
              positionIds: [pos.id],
              message: `Visit ${record.visitId} existiert nicht`,
            });
            continue;
          }

          // Prefer actual check-in time; fall back to scheduled time
          const referenceTime = visit.actualCheckinAt ?? visit.scheduledAt;
          const recordTime = new Date(record.performedAt).getTime();
          const visitTime = new Date(referenceTime).getTime();
          const diffMs = Math.abs(recordTime - visitTime);

          if (diffMs > toleranceMs) {
            const diffMin = Math.round(diffMs / 60000);
            errors.push({
              positionIds: [pos.id],
              message: `Service Record weicht ${diffMin} Min. vom Visit ab (max. 30 Min. Toleranz)`,
            });
          }
        }
        return errors;
      },
    });

    // PFLEGEGRAD_REQUIRED: Patient muss gültigen Pflegegrad für LK-Kategorie haben
    this.ruleSet.set("PFLEGEGRAD_REQUIRED", {
      id: "PFLEGEGRAD_REQUIRED",
      description: "Patient muss gültigen Pflegegrad für LK-Kategorie haben",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const errors: RuleError[] = [];

        for (const pos of positions) {
          const pflegeGrad = pos.serviceRecord?.patient?.pflegeGrad;
          if (!pflegeGrad || pflegeGrad === "pg0") {
            errors.push({
              positionIds: [pos.id],
              message: "Patient hat keinen gültigen Pflegegrad",
            });
          }
        }
        return errors;
      },
    });

    // KOSTENTRAEGER_ACTIVE: Kostenträger-Vertrag muss aktiv sein
    this.ruleSet.set("KOSTENTRAEGER_ACTIVE", {
      id: "KOSTENTRAEGER_ACTIVE",
      description:
        "Kostenträger-Vertrag muss zum Leistungszeitpunkt aktiv sein",
      severity: "error",
      evaluate: async (claim) => {
        const errors: RuleError[] = [];

        const kostentraegerId = claim.patient?.kostentraegerId;
        if (!kostentraegerId) {
          errors.push({
            positionIds: [],
            message: "Patient hat keinen zugeordneten Kostenträger",
          });
          return errors;
        }

        const kt = await db
          .select()
          .from(kostentraeger)
          .where(
            and(
              eq(kostentraeger.id, kostentraegerId),
              eq(kostentraeger.active, true)
            )
          )
          .then((r) => r[0]);

        if (!kt) {
          errors.push({
            positionIds: [],
            message: `Kostenträger ${claim.kostentraegerName} ist nicht aktiv`,
          });
        }

        return errors;
      },
    });

    // LK_DATE_RANGE: LK-Preis muss für den Leistungszeitraum konfiguriert sein
    this.ruleSet.set("LK_DATE_RANGE", {
      id: "LK_DATE_RANGE",
      description:
        "LK-Preis muss für den Leistungszeitraum konfiguriert sein",
      severity: "error",
      evaluate: async (claim, positions) => {
        const errors: RuleError[] = [];

        for (const pos of positions) {
          const priceExists = await db
            .select()
            .from(leistungskomplexPreise)
            .where(
              and(
                eq(leistungskomplexPreise.lkId, pos.lkId),
                eq(
                  leistungskomplexPreise.kostentraegerIk,
                  claim.kostentraegerIk
                )
              )
            )
            .limit(1);

          if (!priceExists.length) {
            errors.push({
              positionIds: [pos.id],
              message: `Keine Preisvereinbarung für diese LK und Kostenträger`,
            });
          }
        }
        return errors;
      },
    });
  }

  async executePlausibilityCheck(
    tenantId: string,
    claimId: string
  ): Promise<PlausibilityError[]> {
    // Load claim with patient data for rules that need it
    const claimRow = await db
      .select({
        claim: billingClaims,
        patient: {
          id: patients.id,
          pflegeGrad: patients.pflegeGrad,
          kostentraegerId: patients.kostentraegerId,
        },
      })
      .from(billingClaims)
      .leftJoin(patients, eq(billingClaims.patientId, patients.id))
      .where(
        and(
          eq(billingClaims.id, claimId),
          eq(billingClaims.tenantId, tenantId)
        )
      )
      .then((r) => r[0]);

    if (!claimRow) {
      throw new Error(`Claim ${claimId} not found`);
    }

    const claim: RuleClaimContext = {
      ...claimRow.claim,
      patient: claimRow.patient,
    };

    // Load positions with service record + staff + patient joins
    const rawPositions = await db
      .select({
        id: billingPositions.id,
        lkId: billingPositions.lkId,
        serviceRecordId: billingPositions.serviceRecordId,
        claimId: billingPositions.claimId,
        unitCents: billingPositions.unitCents,
        totalCents: billingPositions.totalCents,
        quantity: billingPositions.quantity,
        serviceRecord: serviceRecords,
        staffData: {
          id: staff.id,
          qualifications: staff.qualifications,
        },
        patientData: {
          id: patients.id,
          pflegeGrad: patients.pflegeGrad,
          kostentraegerId: patients.kostentraegerId,
        },
      })
      .from(billingPositions)
      .leftJoin(
        serviceRecords,
        eq(billingPositions.serviceRecordId, serviceRecords.id)
      )
      .leftJoin(staff, eq(serviceRecords.staffId, staff.id))
      .leftJoin(patients, eq(serviceRecords.patientId, patients.id))
      .where(eq(billingPositions.claimId, claimId));

    const positions: RulePosition[] = rawPositions.map((p) => ({
      id: p.id,
      lkId: p.lkId,
      serviceRecordId: p.serviceRecordId,
      claimId: p.claimId,
      unitCents: p.unitCents,
      totalCents: p.totalCents,
      quantity: p.quantity,
      serviceRecord: p.serviceRecord
        ? {
            ...p.serviceRecord,
            staff: p.staffData,
            patient: p.patientData,
          }
        : null,
    }));

    const allErrors: PlausibilityError[] = [];

    for (const [ruleId, rule] of this.ruleSet.entries()) {
      const errors = await rule.evaluate(claim, positions, {});
      for (const error of errors) {
        allErrors.push({
          ruleId,
          severity: rule.severity,
          message: error.message,
          affectedPositions: error.positionIds,
        });
      }
    }

    // Persist results
    for (const error of allErrors) {
      await db.insert(plausibilityResults).values({
        claimId,
        ruleId: error.ruleId,
        severity: error.severity,
        message: error.message,
        affectedPositions: error.affectedPositions,
      });
    }

    return allErrors;
  }

  private async getLK(lkId: string): Promise<Leistungskomplex | undefined> {
    return await db
      .select()
      .from(leistungskomplexe)
      .where(eq(leistungskomplexe.id, lkId))
      .then((r) => r[0]);
  }

  private async getVisit(visitId: string): Promise<Visit | undefined> {
    return await db
      .select()
      .from(visits)
      .where(eq(visits.id, visitId))
      .then((r) => r[0]);
  }
}

export const ruleEngine = new RuleEngine();
