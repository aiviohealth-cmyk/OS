// @ts-nocheck
import { db } from "@aivio/db";
import {
  invoices,
  payments,
  paymentMatches,
  eq,
  and,
  inArray,
  sql,
} from "@aivio/db";

export interface AgingBucket {
  label: "1-30" | "31-60" | "61-90" | ">90";
  count: number;
  totalOpenCents: number;
}

export interface OpenItemsSummary {
  totalOpenCents: number;
  totalReceivedThisMonthCents: number;
  buckets: AgingBucket[];
  items: OpenItemDetail[];
}

export interface OpenItemDetail {
  invoiceId: string;
  invoiceNumber: string;
  totalCents: number;
  paidCents: number;
  openCents: number;
  invoiceDate: string;
  dueDateDays: number;
  dueDate: string;
  daysOverdue: number;
  status: string;
}

export class OpenItemsService {
  async getOpenItems(tenantId: string): Promise<OpenItemsSummary> {
    const today = new Date();
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const openInvoices = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.tenantId, tenantId),
          inArray(invoices.status, ["open", "partial", "overdue"]),
        ),
      );

    const items: OpenItemDetail[] = openInvoices.map((inv) => {
      const invoiceDate = new Date(inv.invoiceDate);
      const dueDate = new Date(invoiceDate);
      dueDate.setDate(dueDate.getDate() + inv.dueDateDays);
      const daysOverdue = Math.max(
        0,
        Math.floor(
          (today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24),
        ),
      );

      return {
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        totalCents: inv.totalCents,
        paidCents: inv.paidCents,
        openCents: inv.totalCents - inv.paidCents,
        invoiceDate: inv.invoiceDate,
        dueDateDays: inv.dueDateDays,
        dueDate: dueDate.toISOString().substring(0, 10),
        daysOverdue,
        status: inv.status,
      };
    });

    const buckets: AgingBucket[] = [
      { label: "1-30", count: 0, totalOpenCents: 0 },
      { label: "31-60", count: 0, totalOpenCents: 0 },
      { label: "61-90", count: 0, totalOpenCents: 0 },
      { label: ">90", count: 0, totalOpenCents: 0 },
    ];

    let totalOpenCents = 0;
    for (const item of items) {
      totalOpenCents += item.openCents;
      const bucket = this.assignBucket(item.daysOverdue);
      const b = buckets.find((b) => b.label === bucket);
      if (b) {
        b.count++;
        b.totalOpenCents += item.openCents;
      }
    }

    // Payments received this calendar month
    const receivedResult = await db
      .select({ total: sql<number>`coalesce(sum(amount_cents), 0)` })
      .from(payments)
      .where(
        and(
          eq(payments.tenantId, tenantId),
          sql`payment_date >= ${firstOfMonth.toISOString().substring(0, 10)}`,
          inArray(payments.matchStatus, ["matched", "partial"]),
        ),
      );
    const totalReceivedThisMonthCents = Number(receivedResult[0]?.total ?? 0);

    return {
      totalOpenCents,
      totalReceivedThisMonthCents,
      buckets,
      items,
    };
  }

  private assignBucket(daysOverdue: number): AgingBucket["label"] {
    if (daysOverdue <= 30) return "1-30";
    if (daysOverdue <= 60) return "31-60";
    if (daysOverdue <= 90) return "61-90";
    return ">90";
  }
}

export const openItemsService = new OpenItemsService();
