import { createTenantDb, type TenantId } from "@aivio/db";
import { eq, and } from "@aivio/db";
import {
  tiEinrichtungen,
  tiSmcbAntraege,
  type TiEinrichtung,
  type TiSmcbAntrag,
} from "@aivio/db";

export class TiEinrichtungenService {
  constructor(private readonly tenantId: TenantId) {}

  async getOrCreate(): Promise<TiEinrichtung> {
    const db = await createTenantDb(this.tenantId);

    const existing = await db
      .select()
      .from(tiEinrichtungen)
      .where(eq(tiEinrichtungen.tenantId, this.tenantId))
      .limit(1);

    if (existing[0]) return existing[0];

    const [created] = await db
      .insert(tiEinrichtungen)
      .values({ tenantId: this.tenantId })
      .returning();
    return created;
  }

  async get(): Promise<TiEinrichtung | null> {
    const db = await createTenantDb(this.tenantId);
    const rows = await db
      .select()
      .from(tiEinrichtungen)
      .where(eq(tiEinrichtungen.tenantId, this.tenantId))
      .limit(1);
    return rows[0] ?? null;
  }

  async update(data: Partial<TiEinrichtung>): Promise<TiEinrichtung> {
    const db = await createTenantDb(this.tenantId);
    const current = await this.getOrCreate();
    const [updated] = await db
      .update(tiEinrichtungen)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(eq(tiEinrichtungen.id, current.id))
      .returning();
    return updated;
  }

  async listSmcbAntraege(): Promise<TiSmcbAntrag[]> {
    const db = await createTenantDb(this.tenantId);
    return db
      .select()
      .from(tiSmcbAntraege)
      .where(eq(tiSmcbAntraege.tenantId, this.tenantId))
      .orderBy(tiSmcbAntraege.createdAt);
  }

  async createSmcbAntrag(
    data: Pick<
      TiSmcbAntrag,
      | "anbieter"
      | "einrichtungsname"
      | "ikNummer"
      | "ansprechpartnerName"
      | "ansprechpartnerEmail"
      | "ansprechpartnerTelefon"
      | "notizen"
    >,
  ): Promise<TiSmcbAntrag> {
    const db = await createTenantDb(this.tenantId);
    const [created] = await db
      .insert(tiSmcbAntraege)
      .values({ ...data, tenantId: this.tenantId, status: "entwurf" } as any)
      .returning();
    return created;
  }

  async updateSmcbAntrag(
    antragId: string,
    data: Partial<
      Pick<
        TiSmcbAntrag,
        | "status"
        | "referenzNummer"
        | "eingereichtAm"
        | "bescheidAm"
        | "ablehnungsgrund"
        | "notizen"
      >
    >,
  ): Promise<TiSmcbAntrag | null> {
    const db = await createTenantDb(this.tenantId);
    const rows = await db
      .update(tiSmcbAntraege)
      .set({ ...data, updatedAt: new Date() } as any)
      .where(
        and(
          eq(tiSmcbAntraege.id, antragId),
          eq(tiSmcbAntraege.tenantId, this.tenantId),
        ),
      )
      .returning();
    return rows[0] ?? null;
  }
}
