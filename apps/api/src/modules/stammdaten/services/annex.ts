import {
  type TenantId,
  createTenantDb,
  contracts,
  annexAuditLog,
} from "@aivio/db";
import { eq, and, desc } from "@aivio/db";

export type AnnexType = "A" | "B" | "C" | "D";

const ANNEX_COLUMN_MAP = {
  A: "annexASignedAt",
  B: "annexBSignedAt",
  C: "annexCSignedAt",
  D: "annexDAcknowledgedAt",
} as const satisfies Record<AnnexType, keyof typeof contracts.$inferSelect>;

export class AnnexService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async signAnnex(
    contractId: string,
    annex: AnnexType,
    opts: { deviceId?: string; ipAddress?: string; actorUserId?: string },
  ) {
    const db = await createTenantDb(this.tenantId);

    const contract = await db.query.contracts.findFirst({
      where: and(
        eq(contracts.id, contractId),
        eq(contracts.tenantId, this.tenantId),
      ),
    });
    if (!contract) throw new Error("Contract not found");

    const now = new Date();
    const colKey = ANNEX_COLUMN_MAP[annex];
    const action = annex === "D" ? "acknowledged" : "signed";

    const [updated] = await db
      .update(contracts)
      .set({ [colKey]: now, updatedAt: now } as any)
      .where(
        and(
          eq(contracts.id, contractId),
          eq(contracts.tenantId, this.tenantId),
        ),
      )
      .returning();

    await db.insert(annexAuditLog).values({
      tenantId: this.tenantId,
      contractId,
      patientId: contract.patientId,
      annexType: annex,
      action,
      deviceId: opts.deviceId ?? null,
      ipAddress: opts.ipAddress ?? null,
      actorUserId: opts.actorUserId ?? null,
    } as any);

    return updated;
  }

  async revokeAnnex(
    contractId: string,
    annex: AnnexType,
    opts: { ipAddress?: string; actorUserId?: string },
  ) {
    const db = await createTenantDb(this.tenantId);

    const contract = await db.query.contracts.findFirst({
      where: and(
        eq(contracts.id, contractId),
        eq(contracts.tenantId, this.tenantId),
      ),
    });
    if (!contract) throw new Error("Contract not found");

    const now = new Date();
    const colKey = ANNEX_COLUMN_MAP[annex];

    const [updated] = await db
      .update(contracts)
      .set({ [colKey]: null, updatedAt: now } as any)
      .where(
        and(
          eq(contracts.id, contractId),
          eq(contracts.tenantId, this.tenantId),
        ),
      )
      .returning();

    await db.insert(annexAuditLog).values({
      tenantId: this.tenantId,
      contractId,
      patientId: contract.patientId,
      annexType: annex,
      action: "revoked",
      ipAddress: opts.ipAddress ?? null,
      actorUserId: opts.actorUserId ?? null,
    } as any);

    return updated;
  }

  /** Returns the annex consent status from the patient's active contract. */
  async getConsentStatus(patientId: string) {
    const db = await createTenantDb(this.tenantId);

    const contract = await db.query.contracts.findFirst({
      where: and(
        eq(contracts.tenantId, this.tenantId),
        eq(contracts.patientId, patientId),
        eq(contracts.status, "active"),
      ),
      orderBy: [desc(contracts.startDate)],
    });

    if (!contract) {
      return {
        contractId: null,
        annexA: null,
        annexB: null,
        annexC: null,
        annexD: null,
      };
    }

    return {
      contractId: contract.id,
      annexA: contract.annexASignedAt ?? null,
      annexB: contract.annexBSignedAt ?? null,
      annexC: contract.annexCSignedAt ?? null,
      annexD: contract.annexDAcknowledgedAt ?? null,
    };
  }

  /**
   * Voice features require Annex A (Datenverarbeitung) AND Annex C (Sprachaufnahmen).
   * Either missing → blocked.
   */
  async canStartVoice(
    patientId: string,
  ): Promise<{ allowed: boolean; reason: string }> {
    const status = await this.getConsentStatus(patientId);

    if (!status.contractId) {
      return { allowed: false, reason: "NO_ACTIVE_CONTRACT" };
    }
    if (!status.annexA && !status.annexC) {
      return { allowed: false, reason: "ANNEX_A_AND_C_MISSING" };
    }
    if (!status.annexA) {
      return { allowed: false, reason: "ANNEX_A_MISSING" };
    }
    if (!status.annexC) {
      return { allowed: false, reason: "ANNEX_C_MISSING" };
    }
    return { allowed: true, reason: "OK" };
  }

  /**
   * Photo upload requires Annex B (Bildaufnahmen).
   */
  async canUploadPhoto(
    patientId: string,
  ): Promise<{ allowed: boolean; reason: string }> {
    const status = await this.getConsentStatus(patientId);

    if (!status.contractId) {
      return { allowed: false, reason: "NO_ACTIVE_CONTRACT" };
    }
    if (!status.annexB) {
      return { allowed: false, reason: "ANNEX_B_MISSING" };
    }
    return { allowed: true, reason: "OK" };
  }

  async getAuditLog(contractId: string) {
    const db = await createTenantDb(this.tenantId);

    return db.query.annexAuditLog.findMany({
      where: and(
        eq(annexAuditLog.contractId, contractId),
        eq(annexAuditLog.tenantId, this.tenantId),
      ),
      orderBy: [desc(annexAuditLog.createdAt)],
    });
  }
}
