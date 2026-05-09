// @ts-nocheck
import { db } from "@aivio/db";
import {
  billingClaims,
  billingPositions,
  type BillingClaim,
  type NewBillingClaim,
  plausibilityResults,
} from "@aivio/db";
import { eq, and } from "@aivio/db";
import { ruleEngine } from "./rule-engine.js";

export class BillingClaimsService {
  async createClaim(
    tenantId: string,
    data: Omit<NewBillingClaim, "tenantId">,
  ): Promise<BillingClaim> {
    const [claim] = await db
      .insert(billingClaims)
      .values({ ...data, tenantId })
      .returning();
    return claim;
  }

  async getClaim(
    tenantId: string,
    claimId: string,
  ): Promise<BillingClaim | undefined> {
    const [claim] = await db
      .select()
      .from(billingClaims)
      .where(
        and(
          eq(billingClaims.id, claimId),
          eq(billingClaims.tenantId, tenantId),
        ),
      );
    return claim;
  }

  async listClaims(
    tenantId: string,
    filters?: {
      status?: string;
      billingPeriodId?: string;
      patientId?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<BillingClaim[]> {
    let query = db
      .select()
      .from(billingClaims)
      .where(eq(billingClaims.tenantId, tenantId));

    if (filters?.status) {
      query = query.where(eq(billingClaims.status, filters.status as any));
    }

    if (filters?.billingPeriodId) {
      query = query.where(
        eq(billingClaims.billingPeriodId, filters.billingPeriodId),
      );
    }

    if (filters?.patientId) {
      query = query.where(eq(billingClaims.patientId, filters.patientId));
    }

    const limit = filters?.limit ?? 100;
    const offset = filters?.offset ?? 0;

    return query.limit(limit).offset(offset);
  }

  async validateClaim(tenantId: string, claimId: string): Promise<any> {
    const claim = await this.getClaim(tenantId, claimId);
    if (!claim) {
      throw new Error(`Claim ${claimId} not found`);
    }

    // Run plausibility checks
    const errors = await ruleEngine.executePlausibilityCheck(tenantId, claimId);

    // Update claim status based on errors
    const hasErrors = errors.some((e) => e.severity === "error");
    const newStatus = hasErrors ? "draft" : "validated";

    const [updatedClaim] = await db
      .update(billingClaims)
      .set({
        status: newStatus,
        updatedAt: new Date(),
      })
      .where(eq(billingClaims.id, claimId))
      .returning();

    return {
      claim: updatedClaim,
      errors,
      hasErrors,
    };
  }

  async getClaimPlausibility(tenantId: string, claimId: string) {
    const claim = await this.getClaim(tenantId, claimId);
    if (!claim) {
      throw new Error(`Claim ${claimId} not found`);
    }

    const results = await db
      .select()
      .from(plausibilityResults)
      .where(eq(plausibilityResults.claimId, claimId));

    return results;
  }

  async resolvePlausibilityError(
    tenantId: string,
    resultId: string,
    overrideReason: string,
    resolvedByUserId: string,
  ) {
    const [updated] = await db
      .update(plausibilityResults)
      .set({
        resolvedAt: new Date(),
        resolvedByUserId,
        overrideReason,
      })
      .where(eq(plausibilityResults.id, resultId))
      .returning();

    return updated;
  }

  async updateClaimStatus(
    tenantId: string,
    claimId: string,
    status: string,
  ): Promise<BillingClaim> {
    const [updated] = await db
      .update(billingClaims)
      .set({
        status: status as any,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(billingClaims.id, claimId),
          eq(billingClaims.tenantId, tenantId),
        ),
      )
      .returning();

    if (!updated) {
      throw new Error(`Claim ${claimId} not found`);
    }

    return updated;
  }
}

export const billingClaimsService = new BillingClaimsService();
