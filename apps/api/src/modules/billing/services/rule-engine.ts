<<<<<<< HEAD
// @ts-nocheck
=======
>>>>>>> develop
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
<<<<<<< HEAD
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
=======
 * Bundesland-aware Plausibility Rule Engine
 *
 * NRW rules apply when bundesland="NRW"; HE rules apply when bundesland="HE".
 * The engine selects the appropriate rule set at check time based on the tenant's bundesland.
 */
export class RuleEngine {
  private nrwRules: Map<string, RuleDefinition> = new Map();
  private heRules: Map<string, RuleDefinition> = new Map();

  constructor() {
    this.initializeNRWRules();
    this.initializeHERules();
  }

  // ─── NRW Rules ────────────────────────────────────────────────────────────

  private initializeNRWRules() {
    // LK_DOUBLE_DAY: LK darf pro Tag max. 1x abgerechnet werden (außer LK07, LK10)
    this.nrwRules.set("LK_DOUBLE_DAY", {
>>>>>>> develop
      id: "LK_DOUBLE_DAY",
      description: "LK darf pro Tag max. 1x abgerechnet werden (außer LK07, LK10 Ausnahmen)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const whitelistLks = ["LK07", "LK10"];
        const countByKey = new Map<string, string[]>();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || whitelistLks.includes(lk.lkNumber)) continue;
          if (!pos.serviceRecord) continue;

          const date = new Date(pos.serviceRecord.performedAt).toISOString().split("T")[0];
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
<<<<<<< HEAD
    this.ruleSet.set("LK_INCOMPATIBLE_PAIR", {
=======
    this.nrwRules.set("LK_INCOMPATIBLE_PAIR", {
>>>>>>> develop
      id: "LK_INCOMPATIBLE_PAIR",
      description: "Bestimmte LK-Kombinationen am selben Tag ausgeschlossen (z.B. LK01 + LK02)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const incompatiblePairs: [string, string][] = [
          ["LK01", "LK02"],
          ["LK03", "LK04"],
        ];

        const byPatientDate = new Map<string, { lkNumber: string; posId: string }[]>();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !pos.serviceRecord) continue;

          const date = new Date(pos.serviceRecord.performedAt).toISOString().split("T")[0];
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
<<<<<<< HEAD
    this.ruleSet.set("LK_QUALIFICATION_REQUIRED", {
=======
    this.nrwRules.set("LK_QUALIFICATION_REQUIRED", {
>>>>>>> develop
      id: "LK_QUALIFICATION_REQUIRED",
      description: "Bestimmte LK erfordern Pflegefachkraft (3-jährige Ausbildung)",
      severity: "error",
      evaluate: async (_claim, positions) => {
        const requiredLks = ["LK31", "LK32", "LK33", "LK34", "LK35", "LK36"];
        const errors: RuleError[] = [];

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !requiredLks.includes(lk.lkNumber)) continue;

          // staff is joined in executePlausibilityCheck; qualifications is a string[]
          const qualifications = pos.serviceRecord?.staff?.qualifications ?? [];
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
<<<<<<< HEAD
    this.ruleSet.set("LK_MONTHLY_LIMIT", {
=======
    this.nrwRules.set("LK_MONTHLY_LIMIT", {
>>>>>>> develop
      id: "LK_MONTHLY_LIMIT",
      description: "LK überschreitet maximale monatliche Abrechenbarkeit (z.B. LK21 max 4x/Monat)",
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

<<<<<<< HEAD
    // VISIT_ALIGNMENT: Service Record muss einem dokumentierten Visit entsprechen (±30 min)
    this.ruleSet.set("VISIT_ALIGNMENT", {
=======
    // VISIT_ALIGNMENT: Service Record muss einem dokumentierten Visit entsprechen (±30 min Toleranz)
    this.nrwRules.set("VISIT_ALIGNMENT", {
>>>>>>> develop
      id: "VISIT_ALIGNMENT",
      description: "Service Record muss einem dokumentierten Visit entsprechen (±30 min Toleranz)",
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
<<<<<<< HEAD
    this.ruleSet.set("PFLEGEGRAD_REQUIRED", {
=======
    this.nrwRules.set("PFLEGEGRAD_REQUIRED", {
>>>>>>> develop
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

<<<<<<< HEAD
    // KOSTENTRAEGER_ACTIVE: Kostenträger-Vertrag muss aktiv sein
    this.ruleSet.set("KOSTENTRAEGER_ACTIVE", {
=======
    // KOSTENTRAEGER_ACTIVE: Kostenträger-Vertrag muss zum Leistungszeitpunkt aktiv sein
    this.nrwRules.set("KOSTENTRAEGER_ACTIVE", {
>>>>>>> develop
      id: "KOSTENTRAEGER_ACTIVE",
      description: "Kostenträger-Vertrag muss zum Leistungszeitpunkt aktiv sein",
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
          .where(and(eq(kostentraeger.id, kostentraegerId), eq(kostentraeger.active, true)))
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
<<<<<<< HEAD
    this.ruleSet.set("LK_DATE_RANGE", {
=======
    this.nrwRules.set("LK_DATE_RANGE", {
>>>>>>> develop
      id: "LK_DATE_RANGE",
      description: "LK-Preis muss für den Leistungszeitraum konfiguriert sein",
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
                eq(leistungskomplexPreise.kostentraegerIk, claim.kostentraegerIk)
              )
            )
            .limit(1);

          if (!priceExists.length) {
            errors.push({
              positionIds: [pos.id],
              message: "Keine Preisvereinbarung für diese LK und Kostenträger",
            });
          }
        }
        return errors;
      },
    });
  }

<<<<<<< HEAD
  async executePlausibilityCheck(tenantId: string, claimId: string): Promise<PlausibilityError[]> {
    // Load claim with patient data for rules that need it
=======
  // ─── Hessen Rules ─────────────────────────────────────────────────────────

  private initializeHERules() {
    // HE_LK_DAILY_MAX: Maximale LK-Anzahl pro Tag in Hessen (max. 5 LK/Tag)
    this.heRules.set("HE_LK_DAILY_MAX", {
      id: "HE_LK_DAILY_MAX",
      description: "Maximale LK-Anzahl pro Tag in Hessen: max. 5 verschiedene LKs pro Patient/Tag",
      severity: "error",
      evaluate: async (claim, positions) => {
        const maxPerDay = 5;
        const byPatientDate: Map<string, string[]> = new Map();

        for (const pos of positions) {
          const date = new Date(pos.serviceRecord.performedAt).toISOString().split("T")[0];
          const key = `${pos.serviceRecord.patientId}:${date}`;
          if (!byPatientDate.has(key)) byPatientDate.set(key, []);
          byPatientDate.get(key)!.push(pos.id);
        }

        const errors = [];
        for (const [key, posIds] of byPatientDate.entries()) {
          if (posIds.length > maxPerDay) {
            const [, date] = key.split(":");
            errors.push({
              positionIds: posIds,
              message: `HE: Mehr als ${maxPerDay} LKs am ${date} abgerechnet (${posIds.length} gefunden)`,
            });
          }
        }
        return errors;
      },
    });

    // HE_LK_QUALIFICATION: Qualifikationsanforderungen HE-spezifisch (HE11–HE19 = Behandlungspflege)
    this.heRules.set("HE_LK_QUALIFICATION", {
      id: "HE_LK_QUALIFICATION",
      description: "HE Behandlungspflege-LKs (HE11–HE19) erfordern Pflegefachkraft oder Arzt",
      severity: "error",
      evaluate: async (claim, positions) => {
        const treatmentLks = [
          "HE11",
          "HE12",
          "HE13",
          "HE14",
          "HE15",
          "HE16",
          "HE17",
          "HE18",
          "HE19",
        ];
        const errors = [];

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !treatmentLks.includes(lk.lkNumber)) continue;

          const staffQualifications = pos.serviceRecord?.staff?.qualifications ?? [];
          const qualified =
            staffQualifications.includes("Pflegefachkraft") ||
            staffQualifications.includes("Arzt") ||
            staffQualifications.includes("MTA");

          if (!qualified) {
            errors.push({
              positionIds: [pos.id],
              message: `HE: ${lk.lkNumber} (Behandlungspflege) erfordert Pflegefachkraft oder Arzt`,
            });
          }
        }
        return errors;
      },
    });

    // HE_TOUR_ALIGNMENT: Tour-Zeiten müssen mit HE-Vertragszeiten übereinstimmen (±20 Min.)
    this.heRules.set("HE_TOUR_ALIGNMENT", {
      id: "HE_TOUR_ALIGNMENT",
      description: "HE: Service Record muss einem Visit entsprechen (±20 Min. — strenger als NRW)",
      severity: "error",
      evaluate: async (claim, positions) => {
        const toleranceMinutes = 20; // Hessen: stricter than NRW's 30 min
        const errors = [];

        for (const pos of positions) {
          const record = pos.serviceRecord;

          if (!record.visitId) {
            errors.push({
              positionIds: [pos.id],
              message: "HE: Service Record muss einem Visit zugeordnet sein",
            });
            continue;
          }

          try {
            const visit = await this.getVisit(record.visitId);
            if (!visit) {
              errors.push({
                positionIds: [pos.id],
                message: `HE: Visit ${record.visitId} existiert nicht`,
              });
              continue;
            }

            const recordTime = new Date(record.performedAt).getTime();
            const visitTime = new Date(visit.actualCheckinAt ?? visit.scheduledAt).getTime();
            const diffMinutes = Math.abs(recordTime - visitTime) / (1000 * 60);

            if (diffMinutes > toleranceMinutes) {
              errors.push({
                positionIds: [pos.id],
                message: `HE: Service Record weicht ${Math.round(diffMinutes)} Min. von Vertragszeit ab (HE-Toleranz: ${toleranceMinutes} Min.)`,
              });
            }
          } catch {
            errors.push({
              positionIds: [pos.id],
              message: "HE: Tour-Alignment-Prüfung fehlgeschlagen",
            });
          }
        }
        return errors;
      },
    });

    // HE_KOSTENTRAEGER_RULES: HE-spezifische Kostenträger-Regeln (HE IK-Nummern 580xxxxxx)
    this.heRules.set("HE_KOSTENTRAEGER_RULES", {
      id: "HE_KOSTENTRAEGER_RULES",
      description: "HE: Kostenträger muss ein Hessen-IK haben (IK beginnt mit '580')",
      severity: "error",
      evaluate: async (claim) => {
        const errors = [];
        const ik = claim.kostentraegerIk || "";

        if (!ik.startsWith("580")) {
          errors.push({
            positionIds: [],
            message: `HE: Kostenträger-IK ${ik} ist kein Hessen-Kostenträger (erwartet: 580xxxxxxx)`,
          });
        }
        return errors;
      },
    });

    // HE_DOCUMENTATION_REQUIRED: Pflicht-Dokumentation für HE-Abrechnung
    this.heRules.set("HE_DOCUMENTATION_REQUIRED", {
      id: "HE_DOCUMENTATION_REQUIRED",
      description: "HE: Jeder Service Record muss eine Dokumentationseintrag-Referenz haben",
      severity: "error",
      // TODO(GRAAAAAA-785): ServiceRecord schema hat noch keine docEntryId/docEntryRef-Felder.
      // Regel reaktivieren, sobald Pflegedokumentation-Verlinkung im Schema ergänzt wurde.
      evaluate: async (_claim, _positions): Promise<RuleError[]> => {
        return [];
      },
    });

    // HE_PFLEGEGRAD_BILLING: Pflegegrad-spezifische Abrechnungsregeln HE
    this.heRules.set("HE_PFLEGEGRAD_BILLING", {
      id: "HE_PFLEGEGRAD_BILLING",
      description: "HE: Pflegegrad muss für abgerechneten LK-Typ ausreichen (PG1 nur Grundpflege)",
      severity: "error",
      evaluate: async (claim, positions) => {
        // Behandlungspflege (HE11–HE19) requires at least PG2
        const treatmentLks = [
          "HE11",
          "HE12",
          "HE13",
          "HE14",
          "HE15",
          "HE16",
          "HE17",
          "HE18",
          "HE19",
        ];
        const errors = [];

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk || !treatmentLks.includes(lk.lkNumber)) continue;

          const patient = pos.serviceRecord.patient;
          const pflegeGrad = patient?.pflegeGrad;

          if (!pflegeGrad || pflegeGrad === "pg0" || pflegeGrad === "pg1") {
            errors.push({
              positionIds: [pos.id],
              message: `HE: ${lk.lkNumber} erfordert mind. Pflegegrad 2 (Patient: ${pflegeGrad || "kein PG"})`,
            });
          }
        }
        return errors;
      },
    });

    // HE_MONTHLY_BUDGET: Monatliches Budget-Cap für HE (Betreuungsleistungen max. 4x/Monat)
    this.heRules.set("HE_MONTHLY_BUDGET", {
      id: "HE_MONTHLY_BUDGET",
      description: "HE: Betreuungsleistungen (HE23, HE24) max. 4x pro Monat abrechnungsfähig",
      severity: "warning",
      evaluate: async (claim, positions) => {
        const monthlyLimits: Record<string, number> = {
          HE23: 4, // Betreuungsleistung 30 Min.
          HE24: 4, // Betreuungsleistung 60 Min.
          HE25: 8, // Nachtwache max. 8x/Monat
        };

        const countByLK: Map<string, string[]> = new Map();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk) continue;
          if (!countByLK.has(lk.lkNumber)) countByLK.set(lk.lkNumber, []);
          countByLK.get(lk.lkNumber)!.push(pos.id);
        }

        const errors = [];
        for (const [lkNumber, limit] of Object.entries(monthlyLimits)) {
          const posIds = countByLK.get(lkNumber) || [];
          if (posIds.length > limit) {
            errors.push({
              positionIds: posIds,
              message: `HE: ${lkNumber} überschreitet monatliche Grenze (max. ${limit}x, abgerechnet: ${posIds.length}x)`,
            });
          }
        }
        return errors;
      },
    });

    // HE_LK_INCOMPATIBLE: HE-spezifische inkompatible LK-Paare
    this.heRules.set("HE_LK_INCOMPATIBLE", {
      id: "HE_LK_INCOMPATIBLE",
      description:
        "HE: Inkompatible LK-Paare am selben Tag (HE01+HE02, HE03+HE04 nicht kombinierbar)",
      severity: "error",
      evaluate: async (claim, positions) => {
        const incompatiblePairs: [string, string][] = [
          ["HE01", "HE02"], // Kleine + Große Morgentoilette
          ["HE03", "HE04"], // Teilwäsche + Vollbad
          ["HE06", "HE07"], // Nahrungsaufnahme + Mahlzeitzubereitung nicht kombinierbar
        ];

        const byPatientDate: Map<string, { lkNumber: string; posId: string }[]> = new Map();

        for (const pos of positions) {
          const lk = await this.getLK(pos.lkId);
          if (!lk) continue;
          const date = new Date(pos.serviceRecord.performedAt).toISOString().split("T")[0];
          const key = `${pos.serviceRecord.patientId}:${date}`;
          if (!byPatientDate.has(key)) byPatientDate.set(key, []);
          byPatientDate.get(key)!.push({ lkNumber: lk.lkNumber, posId: pos.id });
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
                message: `HE: ${lk1} und ${lk2} sind am selben Tag nicht kombinierbar`,
              });
            }
          }
        }
        return errors;
      },
    });

    // HE_MULTI_SERVICE: Mehrfachleistungen HE-Regelwerk — max. 2 Besuche/Tag/Patient
    this.heRules.set("HE_MULTI_SERVICE", {
      id: "HE_MULTI_SERVICE",
      description: "HE: Maximal 2 Pflegebesuche pro Patient und Tag ohne Sondergenehmigung",
      severity: "warning",
      evaluate: async (claim, positions) => {
        const maxVisitsPerDay = 2;
        const visitsByPatientDate: Map<string, Set<string>> = new Map();

        for (const pos of positions) {
          const record = pos.serviceRecord;
          if (!record.visitId) continue;
          const date = new Date(record.performedAt).toISOString().split("T")[0];
          const key = `${record.patientId}:${date}`;
          if (!visitsByPatientDate.has(key)) visitsByPatientDate.set(key, new Set());
          visitsByPatientDate.get(key)!.add(record.visitId);
        }

        const errors = [];
        for (const [key, visitIds] of visitsByPatientDate.entries()) {
          if (visitIds.size > maxVisitsPerDay) {
            const [, date] = key.split(":");
            const allPositions = positions
              .filter((p) => {
                const d = new Date(p.serviceRecord.performedAt).toISOString().split("T")[0];
                return d === date;
              })
              .map((p) => p.id);
            errors.push({
              positionIds: allPositions,
              message: `HE: ${visitIds.size} Besuche am ${date} (max. ${maxVisitsPerDay} ohne Sondergenehmigung)`,
            });
          }
        }
        return errors;
      },
    });
  }

  // ─── Execution ────────────────────────────────────────────────────────────

  async executePlausibilityCheck(
    tenantId: string,
    claimId: string,
    bundesland?: string
  ): Promise<PlausibilityError[]> {
>>>>>>> develop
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
      .where(and(eq(billingClaims.id, claimId), eq(billingClaims.tenantId, tenantId)))
      .then((r) => r[0]);

    if (!claimRow) {
      throw new Error(`Claim ${claimId} not found`);
    }

    const claim: RuleClaimContext = {
      ...claimRow.claim,
      patient: claimRow.patient,
    };

<<<<<<< HEAD
=======
    // Resolve bundesland from explicit parameter; defaults to NRW
    const effectiveBundesland = bundesland ?? "NRW";
    const ruleSet = effectiveBundesland === "HE" ? this.heRules : this.nrwRules;

>>>>>>> develop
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
      .leftJoin(serviceRecords, eq(billingPositions.serviceRecordId, serviceRecords.id))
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

<<<<<<< HEAD
    for (const [ruleId, rule] of this.ruleSet.entries()) {
=======
    for (const [ruleId, rule] of ruleSet.entries()) {
>>>>>>> develop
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
<<<<<<< HEAD
=======
      // drizzle-orm's $inferInsert omits nullable jsonb columns from its type; the column exists at runtime
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error — drizzle TS2353: affectedPositions is a nullable jsonb column missing from $inferInsert
>>>>>>> develop
      await db.insert(plausibilityResults).values({
        claimId,
        ruleId: error.ruleId,
        severity: error.severity,
        message: error.message,
        affectedPositions: error.affectedPositions,
<<<<<<< HEAD
      } as any);
=======
      });
>>>>>>> develop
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
