import { db, sql, patients, billingPeriods, eq, and, inArray } from "@aivio/db";

type ConfirmedRow = { patient_id: string; confirmed_count: number };
type ExpectedRow = { patient_id: string; expected_count: number };
type PlausRow = {
  patient_id: string;
  has_open_errors: boolean;
  has_open_warnings: boolean;
};

export type LnPatientStatus = "ready" | "inProgress" | "incomplete";

export interface LnPatientRow {
  patientId: string;
  patientName: string;
  confirmedCount: number;
  expectedCount: number;
  status: LnPatientStatus;
  hasPlausibilityErrors: boolean;
}

export interface LnStatusResponse {
  period: { year: number; month: number };
  summary: { ready: number; inProgress: number; incomplete: number };
  patients: LnPatientRow[];
}

export class LnStatusService {
  async getLnStatus(
    tenantId: string,
    year: number,
    month: number,
  ): Promise<LnStatusResponse> {
    const daysInMonth = new Date(year, month, 0).getDate();
    // Use ISO date strings for raw SQL parameters (postgres-js needs strings for timestamptz)
    const monthStartStr = new Date(year, month - 1, 1).toISOString();
    const monthEndStr = new Date(year, month, 0, 23, 59, 59, 999).toISOString();
    // Date-only strings for the date column comparisons (valid_from / valid_to are DATE type)
    const monthStartDate = `${year}-${String(month).padStart(2, "0")}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const monthEndDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    // 1. Confirmed service records per patient in the month
    const confirmedRows = (await db.execute(
      sql`SELECT patient_id, COUNT(*)::int AS confirmed_count
          FROM service_records
          WHERE tenant_id = ${tenantId}
            AND status IN ('confirmed', 'billed')
            AND performed_at >= ${monthStartStr}::timestamptz
            AND performed_at <= ${monthEndStr}::timestamptz
          GROUP BY patient_id`,
    )) as ConfirmedRow[];

    // 2. Expected LK units per patient from active pflegevertraege
    const expectedRows = (await db.execute(
      sql`SELECT pv.patient_id,
              COALESCE(SUM(
                CASE
                  WHEN pl.frequency = 'daily'  THEN pl.units_per_period * ${daysInMonth}
                  WHEN pl.frequency = 'weekly' THEN pl.units_per_period * ROUND(${daysInMonth}::numeric / 7)
                  ELSE 0
                END
              ), 0)::int AS expected_count
          FROM pflegevertraege pv
          JOIN pflegevertrag_leistungen pl ON pl.pflegevertrag_id = pv.id
          WHERE pv.tenant_id = ${tenantId}
            AND pv.status = 'active'
            AND pv.deleted_at IS NULL
            AND pv.valid_from <= ${monthEndDate}::date
            AND (pv.valid_to IS NULL OR pv.valid_to >= ${monthStartDate}::date)
          GROUP BY pv.patient_id`,
    )) as ExpectedRow[];

    // 3. Plausibility status per patient (only if a billing period exists for this month)
    const [period] = await db
      .select({ id: billingPeriods.id })
      .from(billingPeriods)
      .where(
        and(
          eq(billingPeriods.tenantId, tenantId),
          eq(billingPeriods.year, year),
          eq(billingPeriods.month, month),
        ),
      );

    const plausibilityMap = new Map<
      string,
      { hasOpenErrors: boolean; hasOpenWarnings: boolean }
    >();
    if (period) {
      const plausRows = (await db.execute(
        sql`SELECT bc.patient_id,
                BOOL_OR(pr.severity = 'error'   AND pr.resolved_at IS NULL) AS has_open_errors,
                BOOL_OR(pr.severity = 'warning' AND pr.resolved_at IS NULL) AS has_open_warnings
            FROM billing_claims bc
            JOIN plausibility_results pr ON pr.claim_id = bc.id
            WHERE bc.billing_period_id = ${period.id}
              AND bc.tenant_id = ${tenantId}
            GROUP BY bc.patient_id`,
      )) as PlausRow[];
      for (const row of plausRows) {
        plausibilityMap.set(row.patient_id, {
          hasOpenErrors: Boolean(row.has_open_errors),
          hasOpenWarnings: Boolean(row.has_open_warnings),
        });
      }
    }

    // 4. Build lookup maps and collect all relevant patient IDs
    const confirmedMap = new Map<string, number>(
      confirmedRows.map((r) => [r.patient_id, r.confirmed_count]),
    );
    const expectedMap = new Map<string, number>(
      expectedRows.map((r) => [r.patient_id, r.expected_count]),
    );

    const patientIds = new Set([
      ...confirmedMap.keys(),
      ...expectedMap.keys(),
      ...plausibilityMap.keys(),
    ]);

    if (patientIds.size === 0) {
      return {
        period: { year, month },
        summary: { ready: 0, inProgress: 0, incomplete: 0 },
        patients: [],
      };
    }

    // 5. Fetch patient display names
    const patientRows = await db
      .select({
        id: patients.id,
        firstName: patients.firstName,
        lastName: patients.lastName,
      })
      .from(patients)
      .where(
        and(
          eq(patients.tenantId, tenantId),
          inArray(patients.id, [...patientIds]),
        ),
      );

    const patientNameMap = new Map(
      patientRows.map((p) => [p.id, `${p.lastName}, ${p.firstName}`]),
    );

    // 6. Determine per-patient status and build result
    const resultPatients: LnPatientRow[] = [];
    for (const patientId of patientIds) {
      const confirmedCount = confirmedMap.get(patientId) ?? 0;
      const expectedCount = expectedMap.get(patientId) ?? 0;
      const plaus = plausibilityMap.get(patientId) ?? {
        hasOpenErrors: false,
        hasOpenWarnings: false,
      };

      let status: LnPatientStatus;
      if (
        plaus.hasOpenErrors ||
        (expectedCount > 0 && confirmedCount < 0.8 * expectedCount)
      ) {
        status = "incomplete";
      } else if (
        confirmedCount >= expectedCount &&
        !plaus.hasOpenErrors &&
        !plaus.hasOpenWarnings
      ) {
        status = "ready";
      } else {
        status = "inProgress";
      }

      resultPatients.push({
        patientId,
        patientName: patientNameMap.get(patientId) ?? "Unbekannt",
        confirmedCount,
        expectedCount,
        status,
        hasPlausibilityErrors: plaus.hasOpenErrors,
      });
    }

    resultPatients.sort((a, b) =>
      a.patientName.localeCompare(b.patientName, "de"),
    );

    // 7. Compute summary
    const summary = { ready: 0, inProgress: 0, incomplete: 0 };
    for (const p of resultPatients) {
      summary[p.status]++;
    }

    return { period: { year, month }, summary, patients: resultPatients };
  }
}

export const lnStatusService = new LnStatusService();
