// @ts-nocheck
import { db, tenantGroups, invoices, tenants, billingClaims } from "@aivio/db";
import { eq, and, sql, inArray, gte, lte } from "@aivio/db";

export type YearMonth = `${number}-${string}`;

export type GroupInvoiceLineItem = {
  tenantId: string;
  tenantName: string;
  description: string;
  totalCents: number;
};

export type GroupInvoice = {
  id: string;
  invoiceNumber: string;
  groupId: string;
  period: string;
  invoiceDate: string;
  billedToAddress: Record<string, unknown> | null;
  lineItems: GroupInvoiceLineItem[];
  totalCents: number;
};

function generateInvoiceNumber(period: YearMonth, sequence: number): string {
  const seq = String(sequence).padStart(4, "0");
  return `SRGR-${period.replace("-", "")}-${seq}`;
}

export const groupInvoiceService = {
  async generate(
    groupId: string,
    period: YearMonth,
    tenantIds?: string[],
  ): Promise<GroupInvoice> {
    const [group] = await db
      .select()
      .from(tenantGroups)
      .where(eq(tenantGroups.id, groupId))
      .limit(1);

    if (!group) throw new Error(`Group ${groupId} not found`);

    const [year, month] = period.split("-").map(Number);
    const startDate = new Date(year, month - 1, 1).toISOString().slice(0, 10);
    const endDate = new Date(year, month, 0).toISOString().slice(0, 10);

    const allGroupTenants = await db
      .select({
        id: tenants.id,
        name: tenants.name,
        billingInvoiceTarget: tenants.billingInvoiceTarget,
      })
      .from(tenants)
      .where(eq(tenants.groupId, groupId));

    const targetTenants = tenantIds
      ? allGroupTenants.filter(
          (t) => tenantIds.includes(t.id) && t.billingInvoiceTarget === "group",
        )
      : allGroupTenants.filter((t) => t.billingInvoiceTarget === "group");

    if (targetTenants.length === 0) {
      throw new Error(
        "No tenants with billing_invoice_target=group found in this group",
      );
    }

    const targetTenantIds = targetTenants.map((t) => t.id);

    const billingRows = await db
      .select({
        tenantId: billingClaims.tenantId,
        totalCents: sql<number>`COALESCE(SUM(${invoices.totalCents}), 0)`,
        claimCount: sql<number>`COUNT(${billingClaims.id})`,
      })
      .from(billingClaims)
      .innerJoin(invoices, eq(invoices.claimId, billingClaims.id))
      .where(
        and(
          inArray(billingClaims.tenantId, targetTenantIds),
          gte(invoices.invoiceDate, startDate),
          lte(invoices.invoiceDate, endDate),
          eq(invoices.invoiceTarget, "single"),
        ),
      )
      .groupBy(billingClaims.tenantId);

    const tenantNameMap = new Map(targetTenants.map((t) => [t.id, t.name]));

    const lineItems: GroupInvoiceLineItem[] = billingRows.map((row) => ({
      tenantId: row.tenantId as string,
      tenantName: tenantNameMap.get(row.tenantId as string) ?? "",
      description: `Sammelabrechnung ${period}`,
      totalCents: Number(row.totalCents ?? 0),
    }));

    const totalCents = lineItems.reduce((s, l) => s + l.totalCents, 0);

    const countRows = await db.execute(sql`
      SELECT COUNT(*) AS seq
      FROM invoices
      WHERE group_id = ${groupId}
        AND invoice_number LIKE ${`SRGR-${period.replace("-", "")}-%%`}
    `);
    const existingCount = Number((countRows as any[])[0]?.seq ?? 0);
    const invoiceNumber = generateInvoiceNumber(period, existingCount + 1);
    const invoiceDate = endDate;
    const billedToAddress = group.holdingAddress as Record<
      string,
      unknown
    > | null;

    const [inv] = await db
      .insert(invoices)
      .values({
        tenantId: targetTenantIds[0],
        invoiceNumber,
        invoiceDate,
        dueDateDays: 30,
        totalCents,
        invoiceTarget: "group",
        groupId,
        billedToAddress: {
          ...billedToAddress,
          name: group.holdingName ?? group.name,
          lineItems,
        },
      })
      .returning();

    return {
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      groupId,
      period,
      invoiceDate,
      billedToAddress,
      lineItems,
      totalCents,
    };
  },

  async list(groupId: string, period?: string) {
    const conditions = [
      eq(invoices.groupId, groupId),
      eq(invoices.invoiceTarget, "group"),
    ];

    if (period) {
      const [year, month] = period.split("-").map(Number);
      const startDate = new Date(year, month - 1, 1).toISOString().slice(0, 10);
      const endDate = new Date(year, month, 0).toISOString().slice(0, 10);
      const rows = await db.execute(sql`
        SELECT * FROM invoices
        WHERE group_id = ${groupId}
          AND invoice_target = 'group'
          AND invoice_date >= ${startDate}
          AND invoice_date <= ${endDate}
        ORDER BY invoice_date DESC
      `);
      return rows as unknown[];
    }

    return db
      .select()
      .from(invoices)
      .where(and(...conditions));
  },

  async getById(invoiceId: string, groupId: string) {
    const [inv] = await db
      .select()
      .from(invoices)
      .where(and(eq(invoices.id, invoiceId), eq(invoices.groupId, groupId)))
      .limit(1);
    return inv ?? null;
  },
};
