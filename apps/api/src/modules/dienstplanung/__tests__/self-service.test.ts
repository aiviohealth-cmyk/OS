import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, staff, eq } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { SelfServiceService } from "../services/self-service.js";
import { ScheduleGeneratorService } from "../services/schedule-generator.js";

let TENANT_ID: TenantId;
let STAFF_ID: string;

describe("Self-Service & SOLL/IST (integration)", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Self-Service Pflegedienst",
        slug: "test-self-service-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [member] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Max",
        lastName: "Mustermann",
        employmentType: "vollzeit",
        weeklyHours: "38.5",
        status: "active",
      })
      .returning();
    STAFF_ID = member!.id;
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("SelfServiceService - Settings", () => {
    it("returns default settings when none set", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const settings = await svc.getSettings();
      expect(settings.selfServiceEnabled).toBe(true);
      expect(settings.availabilityFeatureEnabled).toBe(true);
    });

    it("updates settings", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const updated = await svc.updateSettings({
        availabilityFeatureEnabled: false,
      });
      expect(updated.availabilityFeatureEnabled).toBe(false);

      const retrieved = await svc.getSettings();
      expect(retrieved.availabilityFeatureEnabled).toBe(false);

      await svc.updateSettings({ availabilityFeatureEnabled: true });
    });
  });

  describe("SelfServiceService - PIN management", () => {
    it("rejects PIN verification when no PIN is set", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const valid = await svc.verifyPin(STAFF_ID, "1234");
      expect(valid).toBe(false);
    });

    it("sets a PIN and verifies it correctly", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      await svc.setPin(STAFF_ID, "5678");

      const valid = await svc.verifyPin(STAFF_ID, "5678");
      expect(valid).toBe(true);

      const invalid = await svc.verifyPin(STAFF_ID, "0000");
      expect(invalid).toBe(false);
    });

    it("rejects non-numeric PIN", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      await expect(svc.setPin(STAFF_ID, "abcd")).rejects.toThrow(
        "PIN must be numeric",
      );
    });

    it("rejects PIN shorter than 4 digits", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      await expect(svc.setPin(STAFF_ID, "123")).rejects.toThrow();
    });
  });

  describe("SelfServiceService - Availability", () => {
    it("creates and lists availability for staff", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const record = await svc.createAvailability(STAFF_ID, {
        availabilityDate: "2026-06-10",
        availabilityType: "available",
        startTime: "08:00",
        endTime: "16:00",
      });
      expect(record.id).toBeDefined();
      expect(record.staffId).toBe(STAFF_ID);
      expect(record.availabilityType).toBe("available");

      const list = await svc.listAvailability(STAFF_ID);
      expect(list.some((a) => a.id === record.id)).toBe(true);
    });

    it("deletes availability owned by staff", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const record = await svc.createAvailability(STAFF_ID, {
        availabilityDate: "2026-06-11",
        availabilityType: "vacation",
      });
      const deleted = await svc.deleteAvailability(record.id, STAFF_ID);
      expect(deleted).toBe(true);

      const list = await svc.listAvailability(STAFF_ID, {
        dateFrom: "2026-06-11",
        dateTo: "2026-06-11",
      });
      expect(list.every((a) => a.id !== record.id)).toBe(true);
    });

    it("returns false when deleting another staff's availability", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const record = await svc.createAvailability(STAFF_ID, {
        availabilityDate: "2026-06-12",
        availabilityType: "sick",
      });
      const deleted = await svc.deleteAvailability(record.id, "other-staff-id");
      expect(deleted).toBe(false);
    });
  });

  describe("SelfServiceService - Private appointments", () => {
    it("creates a private appointment", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const appt = await svc.createPrivateAppointment(STAFF_ID, {
        appointmentDate: "2026-06-15",
        startTime: "14:00",
        endTime: "16:00",
        allDay: false,
        title: "Arzttermin",
        note: "Zahnarzt",
      });
      expect(appt.id).toBeDefined();
      expect(appt.title).toBe("Arzttermin");
    });

    it("admin view strips title and note", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const blocks = await svc.listPrivateBlocksForAdmin({
        staffId: STAFF_ID,
        dateFrom: "2026-06-15",
        dateTo: "2026-06-15",
      });
      expect(blocks.length).toBeGreaterThan(0);
      for (const block of blocks) {
        expect(block.title).toBeNull();
        expect(block.note).toBeNull();
        expect(block.type).toBe("private_block");
      }
    });

    it("deletes own private appointment", async () => {
      const svc = new SelfServiceService(TENANT_ID);
      const appt = await svc.createPrivateAppointment(STAFF_ID, {
        appointmentDate: "2026-06-20",
        allDay: true,
        title: "Urlaub privat",
      });
      const deleted = await svc.deletePrivateAppointment(appt.id, STAFF_ID);
      expect(deleted).toBe(true);
    });
  });

  describe("ScheduleGeneratorService - SOLL/IST", () => {
    it("returns SOLL/IST for active staff", async () => {
      const svc = new ScheduleGeneratorService(TENANT_ID);
      const result = await svc.getSollIst(2026, 6);
      expect(Array.isArray(result)).toBe(true);
      const entry = result.find((e) => e.staffId === STAFF_ID);
      expect(entry).toBeDefined();
      expect(entry!.sollHours).toBeGreaterThan(0);
      expect(typeof entry!.istHours).toBe("number");
      expect(typeof entry!.delta).toBe("number");
    });

    it("IST hours reflect actual shifts", async () => {
      const { shifts: shiftsTable } = await import("@aivio/db");
      // Create a known shift
      const [shift] = await db
        .insert(shiftsTable)
        .values({
          tenantId: TENANT_ID,
          staffId: STAFF_ID,
          shiftDate: "2026-06-03",
          shiftType: "morning",
          startTime: "07:00",
          endTime: "15:00",
          status: "published",
        })
        .returning();

      const svc = new ScheduleGeneratorService(TENANT_ID);
      const result = await svc.getSollIst(2026, 6);
      const entry = result.find((e) => e.staffId === STAFF_ID);
      expect(entry!.istHours).toBeGreaterThanOrEqual(8);

      await db.delete(shiftsTable).where(eq(shiftsTable.id, shift!.id));
    });
  });
});
