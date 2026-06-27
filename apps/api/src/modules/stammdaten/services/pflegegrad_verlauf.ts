import { type TenantId, createTenantDb, patients, pflegegradVerlauf } from "@orai/db";
import { and, desc, eq, isNull, sql } from "@orai/db";

type PflegeGrad = "pg0" | "pg1" | "pg2" | "pg3" | "pg4" | "pg5";

export class PflegegradVerlaufService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async listByPatientId(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.pflegegradVerlauf.findMany({
      where: and(
        eq(pflegegradVerlauf.patientId, patientId),
        eq(pflegegradVerlauf.tenantId, this.tenantId)
      ),
      orderBy: [desc(pflegegradVerlauf.gueltigAb)],
    });
  }

  async create(
    patientId: string,
    data: {
      pflegeGrad: string;
      gueltigAb: string;
      gueltigBis?: string | null;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    // Start transaction
    return db.transaction(async (tx) => {
      // If this is the current Pflegegrad (gueltigBis is null), first close the previous current entry
      if (data.gueltigBis === null || data.gueltigBis === undefined) {
        await tx
          .update(pflegegradVerlauf)
          .set({ gueltigBis: sql`(${data.gueltigAb}::date - interval '1 day')::date` })
          .where(
            and(
              eq(pflegegradVerlauf.patientId, patientId),
              eq(pflegegradVerlauf.tenantId, this.tenantId),
              isNull(pflegegradVerlauf.gueltigBis),
              sql`${pflegegradVerlauf.gueltigAb} < ${data.gueltigAb}`
            )
          );
      }

      // Then, create the new verlauf entry
      const verlaufResult = await tx
        .insert(pflegegradVerlauf)
        .values({
          patientId,
          tenantId: this.tenantId,
          pflegeGrad: data.pflegeGrad as PflegeGrad,
          gueltigAb: data.gueltigAb,
          gueltigBis: data.gueltigBis,
        })
        .returning();

      const verlaufEntry = verlaufResult[0];

      // If this is the current Pflegegrad, update the patient's denormalized field
      if (data.gueltigBis === null || data.gueltigBis === undefined) {
        await tx
          .update(patients)
          .set({ pflegeGrad: data.pflegeGrad as PflegeGrad })
          .where(and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)));
      }

      return verlaufEntry;
    });
  }

  async update(
    verlaufId: string,
    patientId: string,
    data: {
      pflegeGrad?: string;
      gueltigAb?: string;
      gueltigBis?: string | null;
    }
  ) {
    const db = await createTenantDb(this.tenantId);

    return db.transaction(async (tx) => {
      const updates: any = {};
      if (data.pflegeGrad !== undefined) updates.pflegeGrad = data.pflegeGrad;
      if (data.gueltigAb !== undefined) updates.gueltigAb = data.gueltigAb;
      if (data.gueltigBis !== undefined) updates.gueltigBis = data.gueltigBis;

      const result = await tx
        .update(pflegegradVerlauf)
        .set(updates)
        .where(and(eq(pflegegradVerlauf.id, verlaufId), eq(pflegegradVerlauf.patientId, patientId)))
        .returning();

      // If this entry is now the current Pflegegrad (gueltigBis is null), update patient and close previous current
      if (data.gueltigBis === null || data.gueltigBis === undefined) {
        // Update patient's denormalized pflegeGrad
        if (data.pflegeGrad !== undefined) {
          await tx
            .update(patients)
            .set({ pflegeGrad: data.pflegeGrad as PflegeGrad })
            .where(and(eq(patients.id, patientId), eq(patients.tenantId, this.tenantId)));
        }

        // Close previous current Pflegegrad entry
        await tx
          .update(pflegegradVerlauf)
          .set({
            gueltigBis: data.gueltigAb
              ? sql`(${data.gueltigAb}::date - interval '1 day')::date`
              : sql`(SELECT gueltig_ab - 1 FROM ${pflegegradVerlauf} WHERE id = ${verlaufId})`,
          })
          .where(
            and(
              eq(pflegegradVerlauf.patientId, patientId),
              isNull(pflegegradVerlauf.gueltigBis),
              sql`${pflegegradVerlauf.id} != ${verlaufId}`
            )
          );
      }

      return result[0];
    });
  }
}
