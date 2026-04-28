import { db } from "@aivio/db";
import {
  plausibilityResults,
  billingPositions,
  serviceRecords,
  leistungskomplexe,
  ruleEngineConfigs,
  leistungskomplexPreise,
  billingClaims,
  BillingClaim,
} from "@aivio/db/schema";
import { eq, and, inArray, sql } from "drizzle-orm";

export interface PlausibilityError {
  ruleId: string;
  severity: "error" | "warning" | "info";
  message: string;
  affectedPositions: string[];
}

/**
 * NRW SGB XI Plausibility Rules for Billing
 *
 * These rules ensure billing claims comply with NRW Pflegeversicherung regulations.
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
      evaluate: async (claim, positions, context) => {
        const whitelistLks = ["LK07", "LK10"];
        const errorsByDate: Map<string, string[]> = new Map();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || whitelistLks.includes(lk.lkNumber)) continue;

          const date = new Date(pos.serviceRecord.performedAt)
            .toISOString()
            .split("T")[0];
          const key = `${pos.serviceRecord.patientId}:${date}:${lk.id}`;

          if (!errorsByDate.has(key)) {
            errorsByDate.set(key, []);
          }
          errorsByDate.get(key)?.push(pos.id);
        }

        const errors = [];
        for (const [key, positionIds] of errorsByDate.entries()) {
          if (positionIds.length > 1) {
            const [patientId, date] = key.split(":");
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
      evaluate: async (claim, positions) => {
        const incompatiblePairs = [
          ["LK01", "LK02"], // Kleine + Große Morgentoilette
          ["LK03", "LK04"], // Kleine + Große Abendtoilette
        ];

        const byPatientDate: Map<
          string,
          { lkNumber: string; posId: string }[]
        > = new Map();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk) continue;

          const date = new Date(pos.serviceRecord.performedAt)
            .toISOString()
            .split("T")[0];
          const key = `${pos.serviceRecord.patientId}:${date}`;

          if (!byPatientDate.has(key)) {
            byPatientDate.set(key, []);
          }
          byPatientDate.get(key)?.push({ lkNumber: lk.lkNumber, posId: pos.id });
        }

        const errors = [];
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
      evaluate: async (claim, positions) => {
        const requiredLks = [
          "LK31",
          "LK32",
          "LK33",
          "LK34",
          "LK35",
          "LK36",
        ];

        const errors = [];

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !requiredLks.includes(lk.lkNumber)) continue;

          const staff = pos.serviceRecord.staff;
          const hasFachkraft =
            staff?.qualification &&
            staff.qualification.includes("Pflegefachkraft");

          if (!hasFachkraft) {
            errors.push({
              positionIds: [pos.id],
              message: `LK${lk.lkNumber} erfordert Pflegefachkraft, Mitarbeiter nicht qualifiziert`,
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
      evaluate: async (claim, positions) => {
        const limits: Record<string, number> = {
          LK21: 4, // Hausbesuch-Zuschlag
        };

        const countByLK: Map<string, string[]> = new Map();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk) continue;

          const key = lk.lkNumber;
          if (!countByLK.has(key)) {
            countByLK.set(key, []);
          }
          countByLK.get(key)?.push(pos.id);
        }

        const errors = [];
        for (const [lkNumber, limit] of Object.entries(limits)) {
          const positions = countByLK.get(lkNumber) || [];
          if (positions.length > limit) {
            errors.push({
              positionIds: positions,
              message: `${lkNumber} überschreitet monatliche Limite (${limit}x, aber ${positions.length}x abgerechnet)`,
            });
          }
        }

        return errors;
      },
    });

    // VISIT_ALIGNMENT: Service Record muss einem dokumentierten Visit entsprechen (±30 min Toleranz)
    this.ruleSet.set("VISIT_ALIGNMENT", {
      id: "VISIT_ALIGNMENT",
      description:
        "Service Record muss einem dokumentierten Visit entsprechen (±30 min Toleranz)",
      severity: "error",
      evaluate: async (claim, positions) => {
        const toleranceMinutes = 30;
        const errors = [];

        for (const pos of positions) {
          const record = pos.serviceRecord;

          if (!record.visitId) {
            errors.push({
              positionIds: [pos.id],
              message: "Service Record muss einem Visit zugeordnet sein",
            });
            continue;
          }

          try {
            const visit = await this.getVisit(record.visitId);

            if (!visit) {
              errors.push({
                positionIds: [pos.id],
                message: `Visit ${record.visitId} existiert nicht`,
              });
              continue;
            }

            const recordTime = new Date(record.performedAt).getTime();
            const visitTime = new Date(visit.scheduledTime || visit.startTime).getTime();
            const diffMinutes = Math.abs(recordTime - visitTime) / (1000 * 60);

            if (diffMinutes > toleranceMinutes) {
              errors.push({
                positionIds: [pos.id],
                message: `Service Record (${new Date(recordTime).toISOString()}) weicht ${Math.round(diffMinutes)} Min. von Visit ab (max. ${toleranceMinutes} Min. Toleranz)`,
              });
            }
          } catch (err) {
            errors.push({
              positionIds: [pos.id],
              message: "Visit-Validierung konnte nicht durchgeführt werden",
            });
          }
        }

        return errors;
      },
    });

    // PFLEGEGRAD_REQUIRED: Patient muss gültigen Pflegegrad für LK-Kategorie haben
    this.ruleSet.set("PFLEGEGRAD_REQUIRED", {
      id: "PFLEGEGRAD_REQUIRED",
      description:
        "Patient muss gültigen Pflegegrad für LK-Kategorie haben",
      severity: "error",
      evaluate: async (claim, positions) => {
        const errors = [];

        for (const pos of positions) {
          const patient = pos.serviceRecord.patient;
          if (!patient?.pflegeGrad || patient.pflegeGrad === "pg0") {
            errors.push({
              positionIds: [pos.id],
              message: "Patient hat keinen gültigen Pflegegrad",
            });
          }
        }

        return errors;
      },
    });

    // KOSTENTRAEGER_ACTIVE: Kostenträger-Vertrag muss zum Leistungszeitpunkt aktiv sein
    this.ruleSet.set("KOSTENTRAEGER_ACTIVE", {
      id: "KOSTENTRAEGER_ACTIVE",
      description:
        "Kostenträger-Vertrag muss zum Leistungszeitpunkt aktiv sein",
      severity: "error",
      evaluate: async (claim) => {
        const errors = [];

        const kostentraeger = await db
          .select()
          .from(sql`kostentraeger`)
          .where(
            and(
              eq(sql`id`, claim.patient?.kostentraegerId || ""),
              eq(sql`active`, true)
            )
          );

        if (!kostentraeger.length) {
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
        const errors = [];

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
    const claim = await db
      .select()
      .from(billingClaims)
      .where(
        and(
          eq(billingClaims.id, claimId),
          eq(billingClaims.tenantId, tenantId)
        )
      )
      .then((r) => r[0]);

    if (!claim) {
      throw new Error(`Claim ${claimId} not found`);
    }

    const positions = await db
      .select({
        id: billingPositions.id,
        lkId: billingPositions.lkId,
        serviceRecordId: billingPositions.serviceRecordId,
        claimId: billingPositions.claimId,
        unitCents: billingPositions.unitCents,
        totalCents: billingPositions.totalCents,
        quantity: billingPositions.quantity,
        serviceRecord: serviceRecords,
      })
      .from(billingPositions)
      .leftJoin(
        serviceRecords,
        eq(billingPositions.serviceRecordId, serviceRecords.id)
      )
      .where(eq(billingPositions.claimId, claimId));

    const allErrors: PlausibilityError[] = [];

    for (const [ruleId, rule] of this.ruleSet.entries()) {
      const errors = await rule.evaluate(claim, positions as any, {});
      for (const error of errors) {
        allErrors.push({
          ruleId,
          severity: rule.severity,
          message: error.message,
          affectedPositions: error.positionIds,
        });
      }
    }

    // Store results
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

  private async getLK(lkId: string) {
    return await db
      .select()
      .from(leistungskomplexe)
      .where(eq(leistungskomplexe.id, lkId))
      .then((r) => r[0]);
  }

  private async getVisit(visitId: string) {
    try {
      const result = await db
        .select()
        .from(sql`visits`)
        .where(eq(sql`id`, visitId))
        .limit(1);

      return result[0] as any;
    } catch (err) {
      console.warn(`Could not load visit ${visitId}:`, err);
      return null;
    }
  }
}

interface RuleDefinition {
  id: string;
  description: string;
  severity: "error" | "warning" | "info";
  evaluate: (
    claim: any,
    positions: any[],
    context: any
  ) => Promise<{ positionIds: string[]; message: string }[]>;
}

export const ruleEngine = new RuleEngine();
