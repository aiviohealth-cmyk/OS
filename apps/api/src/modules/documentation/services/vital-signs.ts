import {
  type TenantId,
  createTenantDb,
  vitalSigns,
  vitalSignThresholds,
  VITAL_SIGN_DEFAULTS,
  eq,
  and,
  desc,
  gte,
  lte,
  inArray,
  sql,
} from "@aivio/db";
import type {
  CreateVitalSign,
  UpdateVitalSign,
  VitalSignSyncPayload,
} from "../schemas/index.js";

const METRIC_KEYS = [
  "systolic_bp",
  "diastolic_bp",
  "pulse",
  "temperature",
  "blood_glucose",
  "o2_saturation",
  "pain_nrs",
] as const;

const READING_FIELD_MAP: Record<string, string> = {
  systolic_bp: "systolicBp",
  diastolic_bp: "diastolicBp",
  pulse: "pulse",
  temperature: "temperature",
  blood_glucose: "bloodGlucose",
  o2_saturation: "o2Saturation",
  pain_nrs: "painNrs",
};

export class VitalSignsService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  private computeAlertFlags(
    reading: Record<string, any>,
    thresholds: Record<string, { min?: number; max?: number }>,
  ): Record<string, boolean> {
    const flags: Record<string, boolean> = {};
    for (const metric of METRIC_KEYS) {
      const fieldName = READING_FIELD_MAP[metric];
      const value = reading[fieldName];
      if (value == null) {
        flags[metric] = false;
        continue;
      }
      const threshold = thresholds[metric];
      if (!threshold) continue;
      const outsideMin = threshold.min != null && value < threshold.min;
      const outsideMax = threshold.max != null && value > threshold.max;
      flags[metric] = outsideMin || outsideMax;
    }
    return flags;
  }

  async getThresholds(
    patientId: string,
  ): Promise<Record<string, { min?: number; max?: number }>> {
    const db = await createTenantDb(this.tenantId);

    const rows = await db.query.vitalSignThresholds.findMany({
      where: and(
        eq(vitalSignThresholds.patientId, patientId),
        eq(vitalSignThresholds.tenantId, this.tenantId),
      ),
    });

    const merged: Record<string, { min?: number; max?: number }> = {
      ...VITAL_SIGN_DEFAULTS,
    };

    for (const row of rows) {
      merged[row.metric] = {
        min: row.minValue != null ? Number(row.minValue) : undefined,
        max: row.maxValue != null ? Number(row.maxValue) : undefined,
      };
    }

    return merged;
  }

  async setThreshold(
    patientId: string,
    metric: string,
    minValue?: number,
    maxValue?: number,
  ) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .insert(vitalSignThresholds)
      .values({
        tenantId: this.tenantId,
        patientId,
        metric,
        minValue: minValue ?? null,
        maxValue: maxValue ?? null,
      } as any)
      .onConflictDoUpdate({
        target: [
          vitalSignThresholds.tenantId,
          vitalSignThresholds.patientId,
          vitalSignThresholds.metric,
        ],
        set: {
          minValue: minValue ?? null,
          maxValue: maxValue ?? null,
          updatedAt: new Date(),
        } as any,
      })
      .returning();

    return result;
  }

  async findByPatientId(
    patientId: string,
    filters?: { from?: string; to?: string; metrics?: string[] },
  ) {
    const db = await createTenantDb(this.tenantId);
    const thresholds = await this.getThresholds(patientId);

    const whereConditions: any[] = [
      eq(vitalSigns.patientId, patientId),
      eq(vitalSigns.tenantId, this.tenantId),
    ];

    if (filters?.from) {
      whereConditions.push(gte(vitalSigns.recordedAt, new Date(filters.from)));
    }
    if (filters?.to) {
      whereConditions.push(lte(vitalSigns.recordedAt, new Date(filters.to)));
    }

    const rows = await db.query.vitalSigns.findMany({
      where: and(...whereConditions),
      orderBy: desc(vitalSigns.recordedAt),
    });

    return rows.map((row) => ({
      ...row,
      alertFlags: this.computeAlertFlags(row as any, thresholds),
    }));
  }

  async findById(id: string) {
    const db = await createTenantDb(this.tenantId);

    const row = await db.query.vitalSigns.findFirst({
      where: and(eq(vitalSigns.id, id), eq(vitalSigns.tenantId, this.tenantId)),
    });

    if (!row) return null;

    const thresholds = await this.getThresholds((row as any).patientId);

    return {
      ...row,
      alertFlags: this.computeAlertFlags(row as any, thresholds),
    };
  }

  async create(data: CreateVitalSign, recordedBy: string) {
    const db = await createTenantDb(this.tenantId);

    const [row] = await db
      .insert(vitalSigns)
      .values({
        tenantId: this.tenantId,
        patientId: data.patientId,
        recordedBy,
        recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
        systolicBp: data.systolicBp ?? null,
        diastolicBp: data.diastolicBp ?? null,
        pulse: data.pulse ?? null,
        temperature: data.temperature != null ? String(data.temperature) : null,
        bloodGlucose:
          data.bloodGlucose != null ? String(data.bloodGlucose) : null,
        o2Saturation: data.o2Saturation ?? null,
        weight: data.weight != null ? String(data.weight) : null,
        painNrs: data.painNrs ?? null,
        notes: data.notes ?? null,
        clientId: data.clientId ?? null,
      } as any)
      .returning();

    const thresholds = await this.getThresholds(data.patientId);

    return {
      ...row,
      alertFlags: this.computeAlertFlags(row as any, thresholds),
    };
  }

  async update(id: string, data: UpdateVitalSign) {
    const db = await createTenantDb(this.tenantId);

    const [row] = await db
      .update(vitalSigns)
      .set({
        ...(data.recordedAt != null && {
          recordedAt: new Date(data.recordedAt),
        }),
        ...(data.systolicBp !== undefined && { systolicBp: data.systolicBp }),
        ...(data.diastolicBp !== undefined && {
          diastolicBp: data.diastolicBp,
        }),
        ...(data.pulse !== undefined && { pulse: data.pulse }),
        ...(data.temperature !== undefined && {
          temperature:
            data.temperature != null ? String(data.temperature) : null,
        }),
        ...(data.bloodGlucose !== undefined && {
          bloodGlucose:
            data.bloodGlucose != null ? String(data.bloodGlucose) : null,
        }),
        ...(data.o2Saturation !== undefined && {
          o2Saturation: data.o2Saturation,
        }),
        ...(data.weight !== undefined && {
          weight: data.weight != null ? String(data.weight) : null,
        }),
        ...(data.painNrs !== undefined && { painNrs: data.painNrs }),
        ...(data.notes !== undefined && { notes: data.notes }),
        updatedAt: new Date(),
      } as any)
      .where(and(eq(vitalSigns.id, id), eq(vitalSigns.tenantId, this.tenantId)))
      .returning();

    if (!row) return null;

    const thresholds = await this.getThresholds((row as any).patientId);

    return {
      ...row,
      alertFlags: this.computeAlertFlags(row as any, thresholds),
    };
  }

  async delete(id: string) {
    const db = await createTenantDb(this.tenantId);

    const [result] = await db
      .delete(vitalSigns)
      .where(and(eq(vitalSigns.id, id), eq(vitalSigns.tenantId, this.tenantId)))
      .returning();

    return result;
  }

  async bulkSync(
    entries: VitalSignSyncPayload[],
  ): Promise<{ synced: any[]; errors: any[] }> {
    const db = await createTenantDb(this.tenantId);

    const synced: any[] = [];
    const errors: any[] = [];

    for (const entry of entries) {
      try {
        const existing = await db.query.vitalSigns.findFirst({
          where: eq(vitalSigns.clientId, entry.clientId),
        });

        if (existing) {
          synced.push({ clientId: entry.clientId, serverId: existing.id });
        } else {
          const [created] = await db
            .insert(vitalSigns)
            .values({
              tenantId: this.tenantId,
              patientId: entry.patientId,
              recordedAt: new Date(entry.recordedAt),
              systolicBp: entry.systolicBp ?? null,
              diastolicBp: entry.diastolicBp ?? null,
              pulse: entry.pulse ?? null,
              temperature:
                entry.temperature != null ? String(entry.temperature) : null,
              bloodGlucose:
                entry.bloodGlucose != null ? String(entry.bloodGlucose) : null,
              o2Saturation: entry.o2Saturation ?? null,
              weight: entry.weight != null ? String(entry.weight) : null,
              painNrs: entry.painNrs ?? null,
              notes: entry.notes ?? null,
              clientId: entry.clientId,
            } as any)
            .returning();

          synced.push({ clientId: entry.clientId, serverId: created.id });
        }
      } catch (error: any) {
        errors.push({ clientId: entry.clientId, error: error.message });
      }
    }

    return { synced, errors };
  }

  async getDeltaSync(after: Date) {
    const db = await createTenantDb(this.tenantId);

    return db.query.vitalSigns.findMany({
      where: and(
        eq(vitalSigns.tenantId, this.tenantId),
        sql`${vitalSigns.updatedAt} > ${after}`,
      ),
      orderBy: desc(vitalSigns.updatedAt),
    });
  }
}
