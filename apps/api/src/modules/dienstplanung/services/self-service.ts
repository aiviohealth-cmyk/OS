// @ts-nocheck
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "@aivio/db";
import {
  staff,
  availability,
  privateAppointments,
  tenantConfig,
  eq,
  and,
  gte,
  lte,
} from "@aivio/db";
import type { Availability, PrivateAppointment } from "@aivio/db";

function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPinHash(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const computed = scryptSync(pin, salt, 32).toString("hex");
  return timingSafeEqual(
    Buffer.from(hash, "hex"),
    Buffer.from(computed, "hex"),
  );
}

export class SelfServiceService {
  constructor(private tenantId: string) {}

  async getSettings() {
    const [config] = await db
      .select({
        selfServiceEnabled: tenantConfig.selfServiceEnabled,
        availabilityFeatureEnabled: tenantConfig.availabilityFeatureEnabled,
      })
      .from(tenantConfig)
      .where(eq(tenantConfig.tenantId, this.tenantId));
    return {
      selfServiceEnabled: config?.selfServiceEnabled ?? true,
      availabilityFeatureEnabled: config?.availabilityFeatureEnabled ?? true,
    };
  }

  async updateSettings(data: {
    selfServiceEnabled?: boolean;
    availabilityFeatureEnabled?: boolean;
  }) {
    const existing = await db
      .select()
      .from(tenantConfig)
      .where(eq(tenantConfig.tenantId, this.tenantId));

    if (existing.length === 0) {
      await db
        .insert(tenantConfig)
        .values({ tenantId: this.tenantId, ...data });
    } else {
      await db
        .update(tenantConfig)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(tenantConfig.tenantId, this.tenantId));
    }
    return this.getSettings();
  }

  async verifyPin(staffId: string, pin: string): Promise<boolean> {
    const [member] = await db
      .select({ selfServicePinHash: staff.selfServicePinHash })
      .from(staff)
      .where(and(eq(staff.id, staffId), eq(staff.tenantId, this.tenantId)));

    if (!member || !member.selfServicePinHash) return false;
    return verifyPinHash(pin, member.selfServicePinHash);
  }

  async setPin(staffId: string, pin: string): Promise<void> {
    if (pin.length < 4 || pin.length > 8)
      throw new Error("PIN must be 4-8 digits");
    if (!/^\d+$/.test(pin)) throw new Error("PIN must be numeric");
    const hash = hashPin(pin);
    await db
      .update(staff)
      .set({ selfServicePinHash: hash })
      .where(and(eq(staff.id, staffId), eq(staff.tenantId, this.tenantId)));
  }

  // Availability management (self-service: staff manages own)
  async listAvailability(
    staffId: string,
    filters: { dateFrom?: string; dateTo?: string } = {},
  ): Promise<Availability[]> {
    const conditions = [
      eq(availability.tenantId, this.tenantId),
      eq(availability.staffId, staffId),
    ];
    if (filters.dateFrom)
      conditions.push(gte(availability.availabilityDate, filters.dateFrom));
    if (filters.dateTo)
      conditions.push(lte(availability.availabilityDate, filters.dateTo));
    return db
      .select()
      .from(availability)
      .where(and(...conditions))
      .orderBy(availability.availabilityDate);
  }

  async createAvailability(
    staffId: string,
    data: {
      availabilityDate: string;
      availabilityType: Availability["availabilityType"];
      startTime?: string;
      endTime?: string;
      note?: string;
    },
  ): Promise<Availability> {
    const [record] = await db
      .insert(availability)
      .values({ ...data, staffId, tenantId: this.tenantId })
      .returning();
    return record!;
  }

  async deleteAvailability(id: string, staffId: string): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(availability)
      .where(
        and(
          eq(availability.id, id),
          eq(availability.staffId, staffId),
          eq(availability.tenantId, this.tenantId),
        ),
      );
    if (!existing) return false;
    await db.delete(availability).where(eq(availability.id, id));
    return true;
  }

  // Private appointments
  async listPrivateAppointments(
    staffId: string,
    filters: { dateFrom?: string; dateTo?: string } = {},
  ): Promise<PrivateAppointment[]> {
    const conditions = [
      eq(privateAppointments.tenantId, this.tenantId),
      eq(privateAppointments.staffId, staffId),
    ];
    if (filters.dateFrom)
      conditions.push(
        gte(privateAppointments.appointmentDate, filters.dateFrom),
      );
    if (filters.dateTo)
      conditions.push(lte(privateAppointments.appointmentDate, filters.dateTo));
    return db
      .select()
      .from(privateAppointments)
      .where(and(...conditions))
      .orderBy(privateAppointments.appointmentDate);
  }

  async createPrivateAppointment(
    staffId: string,
    data: {
      appointmentDate: string;
      startTime?: string;
      endTime?: string;
      allDay?: boolean;
      title?: string;
      note?: string;
    },
  ): Promise<PrivateAppointment> {
    const [record] = await db
      .insert(privateAppointments)
      .values({ ...data, staffId, tenantId: this.tenantId })
      .returning();
    return record!;
  }

  async deletePrivateAppointment(
    id: string,
    staffId: string,
  ): Promise<boolean> {
    const [existing] = await db
      .select()
      .from(privateAppointments)
      .where(
        and(
          eq(privateAppointments.id, id),
          eq(privateAppointments.staffId, staffId),
          eq(privateAppointments.tenantId, this.tenantId),
        ),
      );
    if (!existing) return false;
    await db.delete(privateAppointments).where(eq(privateAppointments.id, id));
    return true;
  }

  // Admin view: private appointments as opaque "blocked" periods (no title/note)
  async listPrivateBlocksForAdmin(
    filters: { staffId?: string; dateFrom?: string; dateTo?: string } = {},
  ) {
    const conditions = [eq(privateAppointments.tenantId, this.tenantId)];
    if (filters.staffId)
      conditions.push(eq(privateAppointments.staffId, filters.staffId));
    if (filters.dateFrom)
      conditions.push(
        gte(privateAppointments.appointmentDate, filters.dateFrom),
      );
    if (filters.dateTo)
      conditions.push(lte(privateAppointments.appointmentDate, filters.dateTo));

    const rows = await db
      .select()
      .from(privateAppointments)
      .where(and(...conditions));

    // Strip private fields
    return rows.map(({ title: _t, note: _n, ...rest }) => ({
      ...rest,
      title: null,
      note: null,
      type: "private_block",
    }));
  }
}
