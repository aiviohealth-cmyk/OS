import {
  type createTenantDb,
  tiEinrichtungen,
  tiSmcbAntraege,
  eq,
  and,
  desc,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import type {
  SmcbAntragCreate,
  SmcbAntragUpdate,
  TiStatusUpdate,
} from "../schemas/index.js";

export type TenantDb = Awaited<ReturnType<typeof createTenantDb>>;

export class TiEinrichtungService {
  // ---- TI-Status ----

  async getStatus(db: TenantDb, tenantId: TenantId) {
    const row = await db.query.tiEinrichtungen.findFirst({
      where: eq(tiEinrichtungen.tenantId, tenantId),
    });
    return row ?? null;
  }

  async upsertStatus(db: TenantDb, tenantId: TenantId, data: TiStatusUpdate) {
    const patch: any = { updatedAt: new Date() };
    if (data.smcbInhaber !== undefined) patch.smcbInhaber = data.smcbInhaber;
    if (data.smcbIkNummer !== undefined) patch.smcbIkNummer = data.smcbIkNummer;
    if (data.smcbAusstellerAnbieter !== undefined)
      patch.smcbAusstellerAnbieter = data.smcbAusstellerAnbieter;
    if (data.smcbAusgestelltAm !== undefined)
      patch.smcbAusgestelltAm = new Date(data.smcbAusgestelltAm);
    if (data.smcbGueltigBis !== undefined)
      patch.smcbGueltigBis = new Date(data.smcbGueltigBis);
    if (data.kimAdresse !== undefined) {
      patch.kimAdresse = data.kimAdresse;
      patch.kimAdresseAktiviertAm = new Date();
    }
    if (data.onboardingStatus !== undefined)
      patch.onboardingStatus = data.onboardingStatus;
    if (data.vzdRegistriert !== undefined) {
      patch.vzdRegistriert = data.vzdRegistriert;
      if (data.vzdRegistriert) patch.vzdRegistriertAm = new Date();
    }

    const existing = await db.query.tiEinrichtungen.findFirst({
      where: eq(tiEinrichtungen.tenantId, tenantId),
    });

    if (existing) {
      const [updated] = await db
        .update(tiEinrichtungen)
        .set(patch)
        .where(eq(tiEinrichtungen.tenantId, tenantId))
        .returning();
      return updated!;
    }
    const [created] = await db
      .insert(tiEinrichtungen)
      .values({ id: crypto.randomUUID(), tenantId, ...patch } as any)
      .returning();
    return created!;
  }

  // ---- SMC-B Anträge ----

  async listAntraege(db: TenantDb, tenantId: TenantId) {
    return db.query.tiSmcbAntraege.findMany({
      where: eq(tiSmcbAntraege.tenantId, tenantId),
      orderBy: [desc(tiSmcbAntraege.createdAt)],
    });
  }

  async createAntrag(db: TenantDb, tenantId: TenantId, data: SmcbAntragCreate) {
    const [antrag] = await db
      .insert(tiSmcbAntraege)
      .values({
        tenantId,
        anbieter: data.anbieter,
        status: "entwurf",
        einrichtungsname: data.einrichtungsname,
        ikNummer: data.ikNummer,
        ansprechpartnerName: data.ansprechpartnerName ?? null,
        ansprechpartnerEmail: data.ansprechpartnerEmail ?? null,
        ansprechpartnerTelefon: data.ansprechpartnerTelefon ?? null,
        notizen: data.notizen ?? null,
      } as any)
      .returning();

    // Advance TI onboarding status to "smcb_beantragt" if not already further along
    const tiStatus = await this.getStatus(db, tenantId);
    if (!tiStatus || tiStatus.onboardingStatus === "not_started") {
      await this.upsertStatus(db, tenantId, {
        onboardingStatus: "smcb_beantragt",
      });
    }

    return antrag!;
  }

  async updateAntrag(
    db: TenantDb,
    tenantId: TenantId,
    antragId: string,
    data: SmcbAntragUpdate,
  ) {
    const existing = await db.query.tiSmcbAntraege.findFirst({
      where: and(
        eq(tiSmcbAntraege.id, antragId),
        eq(tiSmcbAntraege.tenantId, tenantId),
      ),
    });
    if (!existing) return null;

    const patch: any = { updatedAt: new Date() };
    if (data.status !== undefined) patch.status = data.status;
    if (data.referenzNummer !== undefined)
      patch.referenzNummer = data.referenzNummer;
    if (data.eingereichtAm !== undefined)
      patch.eingereichtAm = new Date(data.eingereichtAm);
    if (data.bescheidAm !== undefined)
      patch.bescheidAm = new Date(data.bescheidAm);
    if (data.ablehnungsgrund !== undefined)
      patch.ablehnungsgrund = data.ablehnungsgrund;
    if (data.notizen !== undefined) patch.notizen = data.notizen;

    const [updated] = await db
      .update(tiSmcbAntraege)
      .set(patch)
      .where(
        and(
          eq(tiSmcbAntraege.id, antragId),
          eq(tiSmcbAntraege.tenantId, tenantId),
        ),
      )
      .returning();
    return updated!;
  }
}
