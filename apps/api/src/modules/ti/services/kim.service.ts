import { and, type createTenantDb, desc, eq, tiEinrichtungen, tiKimNachrichten } from "@orai/db";
import type { TenantId } from "@orai/db";
import { TiGatewayNotConfiguredError } from "../gateway/stub.adapter.js";
import type { TiGatewayAdapter } from "../gateway/ti-gateway.interface.js";
import type { KimSend } from "../schemas/index.js";

type TenantDb = Awaited<ReturnType<typeof createTenantDb>>;

export class KimService {
  constructor(private readonly gateway: TiGatewayAdapter) {}

  async sendNachricht(db: TenantDb, tenantId: TenantId, data: KimSend) {
    // Require tenant to have a KIM address before sending
    const einrichtung = await db.query.tiEinrichtungen.findFirst({
      where: eq(tiEinrichtungen.tenantId, tenantId),
    });
    if (!einrichtung?.kimAdresse) {
      throw new Error("KIM_ADRESSE_FEHLT: Einrichtung hat keine KIM-Adresse konfiguriert.");
    }

    // Create outbound record first so we always have a trace even on gateway failure
    const [nachricht] = await db
      .insert(tiKimNachrichten)
      .values({
        id: crypto.randomUUID(),
        tenantId,
        richtung: "outbound",
        status: "pending" as any,
        absenderKim: einrichtung.kimAdresse,
        empfaengerKim: data.empfaengerKim,
        betreff: data.betreff,
        nachrichtBody: data.nachrichtBody,
        dienstkennung: data.dienstkennung ?? null,
        anhaenge: data.anhaenge
          ? data.anhaenge.map((a) => ({
              dateiname: a.dateiname ?? "",
              mimeType: a.mimeType ?? "",
              groesseBytes: Buffer.byteLength(a.inhaltBase64 ?? "", "base64"),
              s3Key: "",
            }))
          : null,
        sendeVersucheAnzahl: 0,
      } as any)
      .returning();

    try {
      const result = await this.gateway.kimSend({
        absenderKim: einrichtung.kimAdresse,
        empfaengerKim: data.empfaengerKim,
        betreff: data.betreff,
        nachrichtBody: data.nachrichtBody,
        dienstkennung: data.dienstkennung,
        anhaenge: data.anhaenge as any,
      });

      const [sent] = await db
        .update(tiKimNachrichten)
        .set({
          status: "sent",
          gatewayMessageId: result.gatewayMessageId,
          gesendetAm: new Date(),
          sendeVersucheAnzahl: 1,
          updatedAt: new Date(),
        } as any)
        .where(eq(tiKimNachrichten.id, nachricht!.id))
        .returning();
      return { nachricht: sent!, gatewayMessageId: result.gatewayMessageId };
    } catch (err) {
      const isNotConfigured = err instanceof TiGatewayNotConfiguredError;
      await db
        .update(tiKimNachrichten)
        .set({
          status: "failed",
          gatewayFehlerCode: isNotConfigured ? "TI_GATEWAY_NOT_CONFIGURED" : "GATEWAY_ERROR",
          gatewayFehlerText: err instanceof Error ? err.message : String(err),
          sendeVersucheAnzahl: 1,
          updatedAt: new Date(),
        } as any)
        .where(eq(tiKimNachrichten.id, nachricht!.id));
      throw err;
    }
  }

  async getInbox(db: TenantDb, tenantId: TenantId) {
    return db.query.tiKimNachrichten.findMany({
      where: and(eq(tiKimNachrichten.tenantId, tenantId), eq(tiKimNachrichten.richtung, "inbound")),
      orderBy: [desc(tiKimNachrichten.empfangenAm)],
    });
  }

  async getSent(db: TenantDb, tenantId: TenantId) {
    return db.query.tiKimNachrichten.findMany({
      where: and(
        eq(tiKimNachrichten.tenantId, tenantId),
        eq(tiKimNachrichten.richtung, "outbound")
      ),
      orderBy: [desc(tiKimNachrichten.createdAt)],
    });
  }

  async syncInbox(db: TenantDb, tenantId: TenantId) {
    const einrichtung = await db.query.tiEinrichtungen.findFirst({
      where: eq(tiEinrichtungen.tenantId, tenantId),
    });
    if (!einrichtung?.kimAdresse) {
      throw new Error("KIM_ADRESSE_FEHLT: Einrichtung hat keine KIM-Adresse konfiguriert.");
    }

    const messages = await this.gateway.kimFetchInbox(einrichtung.kimAdresse);

    const stored = await Promise.all(
      messages.map(async (msg) => {
        const existing = await db.query.tiKimNachrichten.findFirst({
          where: and(
            eq(tiKimNachrichten.tenantId, tenantId),
            eq(tiKimNachrichten.gatewayMessageId, msg.gatewayMessageId)
          ),
        });
        if (existing) return existing;

        const [created] = await db
          .insert(tiKimNachrichten)
          .values({
            id: crypto.randomUUID(),
            tenantId,
            richtung: "inbound",
            status: "pending" as any,
            absenderKim: msg.absenderKim,
            empfaengerKim: msg.empfaengerKim,
            betreff: msg.betreff,
            nachrichtBody: msg.nachrichtBody,
            gatewayMessageId: msg.gatewayMessageId,
            dienstkennung: msg.dienstkennung ?? null,
            empfangenAm: msg.empfangenAm,
            anhaenge: msg.anhaenge.map((a) => ({ ...a, s3Key: "" })),
            sendeVersucheAnzahl: 0,
          } as any)
          .returning();
        return created!;
      })
    );

    return stored;
  }
}
