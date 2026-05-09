// @ts-nocheck
import {
  db,
  tenants,
  invoices,
  patients,
  visits,
  billing_claims,
} from "@aivio/db";
import { eq, and, sql, gte, lte, isNull, ne } from "@aivio/db";

export type TenantRevenueRow = {
  tenantId: string;
  tenantName: string;
  color: string;
  revenue: number;
  clients: number;
  openInvoices: number;
};

export type RevenueForecastResponse = {
  period: string;
  tenants: TenantRevenueRow[];
  consolidated: {
    revenue: number;
    clients: number;
    openInvoices: number;
  };
};

const PALETTE = [
  "#4F81C7",
  "#E87040",
  "#6BAA5E",
  "#9B59B6",
  "#E74C3C",
  "#1ABC9C",
  "#F39C12",
  "#2C3E50",
];

function tenantColor(tenantId: string): string {
  let hash = 0;
  for (let i = 0; i < tenantId.length; i++) {
    hash = ((hash << 5) - hash + tenantId.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export const revenueReportService = {
  async revenueForecast(
    groupId: string,
    period: string,
  ): Promise<RevenueForecastResponse> {
    const [year, month] = period.split("-").map(Number);
    const startDate = new Date(year, month - 1, 1).toISOString().slice(0, 10);
    const endDate = new Date(year, month, 0).toISOString().slice(0, 10);

    const groupTenants = await db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .where(eq(tenants.groupId, groupId));

    if (groupTenants.length === 0) {
      return {
        period,
        tenants: [],
        consolidated: { revenue: 0, clients: 0, openInvoices: 0 },
      };
    }

    const tenantIds = groupTenants.map((t) => t.id);

    const revenueRows = await db.execute(sql`
      SELECT
        i.tenant_id,
        COALESCE(SUM(i.total_cents), 0) AS revenue_cents,
        COUNT(DISTINCT i.id) FILTER (WHERE i.status = 'open') AS open_invoices
      FROM invoices i
      WHERE i.tenant_id = ANY(${tenantIds}::text[])
        AND i.invoice_date >= ${startDate}
        AND i.invoice_date <= ${endDate}
        AND i.invoice_target = 'single'
      GROUP BY i.tenant_id
    `);

    const clientRows = await db.execute(sql`
      SELECT tenant_id, COUNT(DISTINCT id) AS active_clients
      FROM patients
      WHERE tenant_id = ANY(${tenantIds}::text[])
        AND active = true
      GROUP BY tenant_id
    `);

    const revenueMap = new Map<
      string,
      { revenue: number; openInvoices: number }
    >();
    for (const row of revenueRows.rows) {
      revenueMap.set(row.tenant_id as string, {
        revenue: Number(row.revenue_cents ?? 0),
        openInvoices: Number(row.open_invoices ?? 0),
      });
    }

    const clientMap = new Map<string, number>();
    for (const row of clientRows.rows) {
      clientMap.set(row.tenant_id as string, Number(row.active_clients ?? 0));
    }

    const tenantRows: TenantRevenueRow[] = groupTenants.map((t) => {
      const rev = revenueMap.get(t.id) ?? { revenue: 0, openInvoices: 0 };
      return {
        tenantId: t.id,
        tenantName: t.name,
        color: tenantColor(t.id),
        revenue: rev.revenue,
        clients: clientMap.get(t.id) ?? 0,
        openInvoices: rev.openInvoices,
      };
    });

    const consolidated = {
      revenue: tenantRows.reduce((s, r) => s + r.revenue, 0),
      clients: tenantRows.reduce((s, r) => s + r.clients, 0),
      openInvoices: tenantRows.reduce((s, r) => s + r.openInvoices, 0),
    };

    return { period, tenants: tenantRows, consolidated };
  },

  async kpis(groupId: string): Promise<{
    tenants: Array<{
      tenantId: string;
      tenantName: string;
      color: string;
      staffCount: number;
      clients: number;
      activeVisitsThisMonth: number;
    }>;
    consolidated: {
      staffCount: number;
      clients: number;
      activeVisitsThisMonth: number;
    };
  }> {
    const groupTenants = await db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .where(eq(tenants.groupId, groupId));

    if (groupTenants.length === 0) {
      return {
        tenants: [],
        consolidated: { staffCount: 0, clients: 0, activeVisitsThisMonth: 0 },
      };
    }

    const tenantIds = groupTenants.map((t) => t.id);
    const now = new Date();
    const monthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    ).toISOString();

    const staffRows = await db.execute(sql`
      SELECT tenant_id, COUNT(id) AS staff_count
      FROM staff
      WHERE tenant_id = ANY(${tenantIds}::text[]) AND active = true
      GROUP BY tenant_id
    `);

    const clientRows = await db.execute(sql`
      SELECT tenant_id, COUNT(id) AS client_count
      FROM patients
      WHERE tenant_id = ANY(${tenantIds}::text[]) AND active = true
      GROUP BY tenant_id
    `);

    const visitRows = await db.execute(sql`
      SELECT tenant_id, COUNT(id) AS visit_count
      FROM visits
      WHERE tenant_id = ANY(${tenantIds}::text[])
        AND planned_start >= ${monthStart}
      GROUP BY tenant_id
    `);

    const staffMap = new Map<string, number>();
    for (const r of staffRows.rows)
      staffMap.set(r.tenant_id as string, Number(r.staff_count ?? 0));

    const clientMap = new Map<string, number>();
    for (const r of clientRows.rows)
      clientMap.set(r.tenant_id as string, Number(r.client_count ?? 0));

    const visitMap = new Map<string, number>();
    for (const r of visitRows.rows)
      visitMap.set(r.tenant_id as string, Number(r.visit_count ?? 0));

    const tenantKpis = groupTenants.map((t) => ({
      tenantId: t.id,
      tenantName: t.name,
      color: tenantColor(t.id),
      staffCount: staffMap.get(t.id) ?? 0,
      clients: clientMap.get(t.id) ?? 0,
      activeVisitsThisMonth: visitMap.get(t.id) ?? 0,
    }));

    return {
      tenants: tenantKpis,
      consolidated: {
        staffCount: tenantKpis.reduce((s, r) => s + r.staffCount, 0),
        clients: tenantKpis.reduce((s, r) => s + r.clients, 0),
        activeVisitsThisMonth: tenantKpis.reduce(
          (s, r) => s + r.activeVisitsThisMonth,
          0,
        ),
      },
    };
  },
};
