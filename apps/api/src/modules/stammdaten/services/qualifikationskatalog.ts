import { type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { type TenantId, createTenantDb, eq, qualifikationskatalog, tenants } from "@orai/db";
import { normalizeBundeslandCode } from "../../../lib/bundesland.js";

export interface QualifikationskatalogItem {
  id: string;
  bundesland: string;
  code: string;
  langform: string;
  pillColorFamily: string | null;
  pillTextColor: string | null;
  pillBgColor: string | null;
  pillBgTint: string | null;
  sortOrder: string | null;
}

export class QualifikationskatalogService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByBundesland(bundesland?: string): Promise<QualifikationskatalogItem[]> {
    const db = await createTenantDb(this.tenantId);

    let targetBundesland = bundesland;
    if (!targetBundesland) {
      const tenant = await db.query.tenants.findFirst({
        where: eq(tenants.id, this.tenantId),
      });
      if (tenant?.bundesland) {
        targetBundesland = normalizeBundeslandCode(tenant.bundesland);
      }
    }

    const normalizedBundesland = targetBundesland
      ? normalizeBundeslandCode(targetBundesland)
      : undefined;

    const result = await db
      .select()
      .from(qualifikationskatalog)
      .where(
        normalizedBundesland
          ? eq(qualifikationskatalog.bundesland, normalizedBundesland as any)
          : undefined
      )
      .orderBy(qualifikationskatalog.sortOrder);

    return result.map((row) => ({
      id: row.id,
      bundesland: row.bundesland,
      code: row.code,
      langform: row.langform,
      pillColorFamily: row.pillColorFamily ?? null,
      pillTextColor: row.pillTextColor ?? null,
      pillBgColor: row.pillBgColor ?? null,
      pillBgTint: row.pillBgTint ?? null,
      sortOrder: row.sortOrder ?? null,
    }));
  }

  async resolveShortcode(primaryQualificationCode: string, bundesland?: string): Promise<QualifikationskatalogItem | null> {
    const db = await createTenantDb(this.tenantId);

    let targetBundesland = bundesland;
    if (!targetBundesland) {
      const tenant = await db.query.tenants.findFirst({
        where: eq(tenants.id, this.tenantId),
      });
      if (tenant?.bundesland) {
        targetBundesland = normalizeBundeslandCode(tenant.bundesland);
      }
    }

    const normalizedBundesland = targetBundesland
      ? normalizeBundeslandCode(targetBundesland)
      : undefined;

    if (!normalizedBundesland) return null;

    const [row] = await db
      .select()
      .from(qualifikationskatalog)
      .where(
        eq(qualifikationskatalog.code, primaryQualificationCode) as any
      )
      .limit(1);

    if (!row) return null;

    return {
      id: row.id,
      bundesland: row.bundesland,
      code: row.code,
      langform: row.langform,
      pillColorFamily: row.pillColorFamily ?? null,
      pillTextColor: row.pillTextColor ?? null,
      pillBgColor: row.pillBgColor ?? null,
      pillBgTint: row.pillBgTint ?? null,
      sortOrder: row.sortOrder ?? null,
    };
  }

  async resolveByStaffPrimaryQualification(
    primaryQualification: string | undefined | null,
    tenantBundesland?: string
  ): Promise<QualifikationskatalogItem | null> {
    if (!primaryQualification) return null;

    const db = await createTenantDb(this.tenantId);

    let targetBundesland = tenantBundesland;
    if (!targetBundesland) {
      const tenant = await db.query.tenants.findFirst({
        where: eq(tenants.id, this.tenantId),
      });
      if (tenant?.bundesland) {
        targetBundesland = normalizeBundeslandCode(tenant.bundesland);
      }
    }

    const normalizedBundesland = targetBundesland
      ? normalizeBundeslandCode(targetBundesland)
      : undefined;

    if (!normalizedBundesland) return null;

    const mapping: Record<string, string> = {
      pflegefachkraft: "PFK",
      pflegehilfskraft: "PH",
      pflegeassistent: "PA",
      auszubildende: "AUS",
      honorarkraft: "PK",
      sonstige: "KEINE",
    };

    const targetCode = mapping[primaryQualification];
    if (!targetCode) return null;

    if (targetCode === "PH") {
      const phLG1 = await this.resolveShortcode("PH LG1", normalizedBundesland);
      if (phLG1) return phLG1;
      return this.resolveShortcode("PH LG2", normalizedBundesland);
    }

    return this.resolveShortcode(targetCode, normalizedBundesland);
  }
}
