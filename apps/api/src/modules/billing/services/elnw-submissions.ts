import { db } from "@aivio/db";
import {
  elnwSubmissions,
  billingClaims,
  billingPeriods,
  type ElnwSubmission,
} from "@aivio/db";
import { eq, and } from "@aivio/db";
import { elnwGenerator } from "./elnw-generator.js";
import {
  elnwClearinghouse,
  type IElnwClearinghouse,
} from "./elnw-clearinghouse.js";

const CLEARINGHOUSE_NAME = "ncara";

export class ElnwSubmissionsService {
  constructor(
    private readonly clearinghouse: IElnwClearinghouse = elnwClearinghouse,
  ) {}

  /**
   * Generate eLNW XML for a claim and submit it to nCara.
   * Creates an elnw_submissions record with the XML payload and initial status.
   */
  async submitClaim(
    tenantId: string,
    claimId: string,
  ): Promise<ElnwSubmission> {
    const existing = await db
      .select()
      .from(elnwSubmissions)
      .where(
        and(
          eq(elnwSubmissions.tenantId, tenantId),
          eq(elnwSubmissions.claimId, claimId),
          eq(elnwSubmissions.status, "pending"),
        ),
      )
      .then((r) => r[0]);

    if (existing) {
      throw new Error(
        `A pending submission already exists for claim ${claimId}`,
      );
    }

    const generated = await elnwGenerator.generateXml(tenantId, claimId);

    const claim = await db
      .select({ billingPeriodId: billingClaims.billingPeriodId })
      .from(billingClaims)
      .where(eq(billingClaims.id, claimId))
      .then((r) => r[0]);

    if (!claim) throw new Error(`Claim ${claimId} not found`);

    const result = await this.clearinghouse.submitElnw(generated.xml, {
      leistungserbringerIk: generated.leistungserbringerIk,
      kostentraegerIk: generated.kostentraegerIk,
      versichertenNummer: generated.versichertenNummer,
      leistungszeitraumVon: generated.leistungszeitraumVon,
      leistungszeitraumBis: generated.leistungszeitraumBis,
    });

    const [submission] = await db
      .insert(elnwSubmissions)
      .values({
        tenantId,
        billingPeriodId: claim.billingPeriodId,
        claimId,
        clearinghouse: CLEARINGHOUSE_NAME,
        status: result.status === "rejected" ? "rejected" : "pending",
        referenceId: result.referenceId,
        xmlPayload: generated.xml,
        responsePayload: result.message
          ? JSON.stringify({ message: result.message })
          : null,
        errorMessage: result.status === "rejected" ? result.message : null,
      } as any)
      .returning();

    return submission!;
  }

  /**
   * Submit eLNW for all validated claims in a billing period.
   */
  async submitPeriod(
    tenantId: string,
    periodId: string,
  ): Promise<{ submitted: number; skipped: number; errors: string[] }> {
    const period = await db
      .select()
      .from(billingPeriods)
      .where(
        and(
          eq(billingPeriods.id, periodId),
          eq(billingPeriods.tenantId, tenantId),
        ),
      )
      .then((r) => r[0]);

    if (!period) throw new Error(`Period ${periodId} not found`);

    const claims = await db
      .select({ id: billingClaims.id, status: billingClaims.status })
      .from(billingClaims)
      .where(
        and(
          eq(billingClaims.billingPeriodId, periodId),
          eq(billingClaims.tenantId, tenantId),
        ),
      );

    const eligible = claims.filter((c) =>
      ["validated", "submitted"].includes(c.status),
    );

    let submitted = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const claim of eligible) {
      const existingPending = await db
        .select({ id: elnwSubmissions.id })
        .from(elnwSubmissions)
        .where(
          and(
            eq(elnwSubmissions.claimId, claim.id),
            eq(elnwSubmissions.status, "pending"),
          ),
        )
        .then((r) => r[0]);

      if (existingPending) {
        skipped++;
        continue;
      }

      try {
        await this.submitClaim(tenantId, claim.id);
        submitted++;
      } catch (err) {
        errors.push(`Claim ${claim.id}: ${(err as Error).message}`);
      }
    }

    return { submitted, skipped, errors };
  }

  async getSubmission(
    tenantId: string,
    submissionId: string,
  ): Promise<ElnwSubmission | undefined> {
    return db
      .select()
      .from(elnwSubmissions)
      .where(
        and(
          eq(elnwSubmissions.id, submissionId),
          eq(elnwSubmissions.tenantId, tenantId),
        ),
      )
      .then((r) => r[0]);
  }

  async listSubmissions(
    tenantId: string,
    filters?: {
      billingPeriodId?: string;
      status?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<ElnwSubmission[]> {
    const conditions = [eq(elnwSubmissions.tenantId, tenantId)];
    if (filters?.billingPeriodId) {
      conditions.push(
        eq(elnwSubmissions.billingPeriodId, filters.billingPeriodId),
      );
    }
    if (filters?.status) {
      conditions.push(
        eq(
          elnwSubmissions.status,
          filters.status as "pending" | "accepted" | "rejected" | "timeout",
        ),
      );
    }

    return db
      .select()
      .from(elnwSubmissions)
      .where(and(...conditions))
      .limit(filters?.limit ?? 100)
      .offset(filters?.offset ?? 0);
  }

  /**
   * Poll nCara for status of all pending submissions and update DB records.
   * Called by the hourly cron job.
   */
  async pollPendingSubmissions(
    tenantId: string,
  ): Promise<{ updated: number; errors: number }> {
    const pending = await db
      .select()
      .from(elnwSubmissions)
      .where(
        and(
          eq(elnwSubmissions.tenantId, tenantId),
          eq(elnwSubmissions.status, "pending"),
        ),
      );

    let updated = 0;
    let errors = 0;

    for (const sub of pending) {
      if (!sub.referenceId) continue;
      try {
        const statusResult = await this.clearinghouse.getStatus(
          sub.referenceId,
        );
        if (statusResult.status !== "pending") {
          await db
            .update(elnwSubmissions)
            .set({
              status: statusResult.status as
                | "accepted"
                | "rejected"
                | "timeout",
              responsePayload: JSON.stringify(statusResult),
              errorMessage:
                statusResult.status === "rejected" ||
                statusResult.status === "timeout"
                  ? (statusResult.message ?? null)
                  : null,
            } as any)
            .where(eq(elnwSubmissions.id, sub.id));
          updated++;
        }
      } catch (err) {
        console.error(`[eLNW] Poll failed for submission ${sub.id}:`, err);
        errors++;
      }
    }

    return { updated, errors };
  }
}

export const elnwSubmissionsService = new ElnwSubmissionsService();
