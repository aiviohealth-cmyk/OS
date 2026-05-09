// @ts-nocheck
import { db } from "@aivio/db";
import {
  payments,
  paymentMatches,
  invoices,
  tenants,
  type Payment,
  type Invoice,
  type PaymentMatch,
  type NewPaymentMatch,
  eq,
  and,
  inArray,
  sql,
} from "@aivio/db";
import crypto from "node:crypto";

const CONFIDENCE_EXACT = 0.95;
const CONFIDENCE_AMOUNT = 0.8;
const CONFIDENCE_FUZZY = 0.6;
const CONFIDENCE_THRESHOLD = 0.6;
const FUZZY_TOLERANCE = 0.05; // ±5%
const MAX_DAYS_AFTER_DUE = 60;

interface MatchResult {
  invoiceId: string;
  confidence: number;
  matchedCents: number;
  reason: "exact" | "amount" | "fuzzy";
}

interface OpenItem {
  invoiceId: string;
  invoiceNumber: string;
  totalCents: number;
  paidCents: number;
  openCents: number;
  dueDateDays: number;
  invoiceDate: string;
  status: string;
}

export class PaymentMatcher {
  /**
   * Runs auto-match for all unmatched payments for the tenant.
   * Returns number of payments that were matched.
   */
  async runAutoMatch(tenantId: string): Promise<number> {
    const unmatchedPayments = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.tenantId, tenantId),
          eq(payments.matchStatus, "unmatched"),
        ),
      );

    const openInvoices = await this.getOpenInvoices(tenantId);
    if (!openInvoices.length) return 0;

    let matchedCount = 0;
    for (const payment of unmatchedPayments) {
      const result = this.findBestMatch(payment, openInvoices);
      if (result) {
        await this.createMatch(
          tenantId,
          payment.id,
          result.invoiceId,
          result.matchedCents,
          result.confidence,
          "automatic",
        );
        matchedCount++;
      }
    }
    return matchedCount;
  }

  /**
   * Manually assign a payment to an invoice.
   */
  async manualMatch(
    tenantId: string,
    paymentId: string,
    invoiceId: string,
    amountCents: number,
    userId?: string,
  ): Promise<PaymentMatch> {
    const [payment] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.id, paymentId), eq(payments.tenantId, tenantId)));
    if (!payment) throw new Error(`Payment ${paymentId} not found`);

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.tenantId, tenantId)));
    if (!invoice) throw new Error(`Invoice ${invoiceId} not found`);

    return this.createMatch(
      tenantId,
      paymentId,
      invoiceId,
      amountCents,
      1.0,
      "manual",
      userId,
    );
  }

  /**
   * Remove a match and reset payment/invoice status accordingly.
   */
  async unmatch(tenantId: string, matchId: string): Promise<void> {
    const [match] = await db
      .select()
      .from(paymentMatches)
      .where(
        and(
          eq(paymentMatches.id, matchId),
          eq(paymentMatches.tenantId, tenantId),
        ),
      );
    if (!match) throw new Error(`Match ${matchId} not found`);

    await db.delete(paymentMatches).where(eq(paymentMatches.id, matchId));

    // Recalculate payment match status
    await this.recalculatePaymentStatus(tenantId, match.paymentId);
    // Recalculate invoice paid status
    await this.recalculateInvoiceStatus(tenantId, match.invoiceId);
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private findBestMatch(
    payment: Payment,
    openItems: OpenItem[],
  ): MatchResult | null {
    const candidates: MatchResult[] = [];

    for (const item of openItems) {
      const openCents = item.openCents;

      // Stage 1 — Exact match (95% confidence)
      if (
        payment.amountCents === openCents &&
        payment.purpose &&
        this.containsIkNumber(payment.purpose)
      ) {
        candidates.push({
          invoiceId: item.invoiceId,
          confidence: CONFIDENCE_EXACT,
          matchedCents: openCents,
          reason: "exact",
        });
        continue;
      }

      // Stage 2 — Amount match (80% confidence)
      if (
        payment.amountCents === openCents &&
        this.isWithinDueDateWindow(item, payment)
      ) {
        candidates.push({
          invoiceId: item.invoiceId,
          confidence: CONFIDENCE_AMOUNT,
          matchedCents: openCents,
          reason: "amount",
        });
        continue;
      }

      // Stage 3 — Fuzzy match (60% confidence)
      const tolerance = Math.round(openCents * FUZZY_TOLERANCE);
      const diff = Math.abs(payment.amountCents - openCents);
      if (diff <= tolerance && payment.senderIban) {
        candidates.push({
          invoiceId: item.invoiceId,
          confidence: CONFIDENCE_FUZZY,
          matchedCents: payment.amountCents,
          reason: "fuzzy",
        });
      }
    }

    if (!candidates.length) return null;

    // Pick highest confidence; below threshold → unmatched
    candidates.sort((a, b) => b.confidence - a.confidence);
    const best = candidates[0];
    return best.confidence >= CONFIDENCE_THRESHOLD ? best : null;
  }

  private containsIkNumber(purpose: string): boolean {
    // IK numbers are 9-digit numbers starting with common prefixes
    return /\b\d{9}\b/.test(purpose);
  }

  private isWithinDueDateWindow(item: OpenItem, payment: Payment): boolean {
    const invoiceDate = new Date(item.invoiceDate);
    const dueDate = new Date(invoiceDate);
    dueDate.setDate(dueDate.getDate() + item.dueDateDays);
    const paymentDate = new Date(payment.paymentDate);
    const daysAfterDue = Math.floor(
      (paymentDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    return daysAfterDue >= 0 && daysAfterDue <= MAX_DAYS_AFTER_DUE;
  }

  private async getOpenInvoices(tenantId: string): Promise<OpenItem[]> {
    const rows = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.tenantId, tenantId),
          inArray(invoices.status, ["open", "partial", "overdue"]),
        ),
      );

    return rows.map((inv) => ({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      totalCents: inv.totalCents,
      paidCents: inv.paidCents,
      openCents: inv.totalCents - inv.paidCents,
      dueDateDays: inv.dueDateDays,
      invoiceDate: inv.invoiceDate,
      status: inv.status,
    }));
  }

  private async createMatch(
    tenantId: string,
    paymentId: string,
    invoiceId: string,
    matchedCents: number,
    confidence: number,
    matchType: "automatic" | "manual",
    userId?: string,
  ): Promise<PaymentMatch> {
    const [match] = await db
      .insert(paymentMatches)
      .values({
        id: crypto.randomUUID(),
        tenantId,
        paymentId,
        invoiceId,
        matchedCents,
        matchType,
        confidence,
        createdByUserId: userId ?? null,
      } satisfies NewPaymentMatch)
      .returning();

    await this.recalculatePaymentStatus(tenantId, paymentId);
    await this.recalculateInvoiceStatus(tenantId, invoiceId);

    return match;
  }

  private async recalculatePaymentStatus(
    tenantId: string,
    paymentId: string,
  ): Promise<void> {
    const [payment] = await db
      .select()
      .from(payments)
      .where(and(eq(payments.id, paymentId), eq(payments.tenantId, tenantId)));
    if (!payment) return;

    const matchedResult = await db
      .select({ total: sql<number>`coalesce(sum(matched_cents), 0)` })
      .from(paymentMatches)
      .where(
        and(
          eq(paymentMatches.paymentId, paymentId),
          eq(paymentMatches.tenantId, tenantId),
        ),
      );

    const totalMatched = Number(matchedResult[0]?.total ?? 0);

    let matchStatus: "unmatched" | "matched" | "partial";
    if (totalMatched === 0) {
      matchStatus = "unmatched";
    } else if (totalMatched >= payment.amountCents) {
      matchStatus = "matched";
    } else {
      matchStatus = "partial";
    }

    await db
      .update(payments)
      .set({ matchStatus })
      .where(eq(payments.id, paymentId));
  }

  private async recalculateInvoiceStatus(
    tenantId: string,
    invoiceId: string,
  ): Promise<void> {
    const [invoice] = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.tenantId, tenantId)));
    if (!invoice) return;

    const matchedResult = await db
      .select({ total: sql<number>`coalesce(sum(matched_cents), 0)` })
      .from(paymentMatches)
      .where(
        and(
          eq(paymentMatches.invoiceId, invoiceId),
          eq(paymentMatches.tenantId, tenantId),
        ),
      );

    const paidCents = Number(matchedResult[0]?.total ?? 0);

    let status:
      | "open"
      | "partial"
      | "paid"
      | "overdue"
      | "written_off"
      | "factored" = invoice.status as any;
    if (paidCents >= invoice.totalCents) {
      status = "paid";
    } else if (paidCents > 0) {
      status = "partial";
    } else {
      // Keep existing status unless it was partial
      if (invoice.status === "partial") status = "open";
    }

    await db
      .update(invoices)
      .set({ paidCents, status, updatedAt: new Date() })
      .where(eq(invoices.id, invoiceId));
  }
}

export const paymentMatcher = new PaymentMatcher();
