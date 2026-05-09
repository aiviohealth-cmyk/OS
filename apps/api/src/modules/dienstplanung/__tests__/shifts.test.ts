import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, staff, eq } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { ShiftsService } from "../services/shifts.js";
import { TemplatesService } from "../services/templates.js";
import { AvailabilityService } from "../services/availability.js";
import { ConstraintsService } from "../services/constraints.js";

let TENANT_ID: TenantId;
let STAFF_ID: string;

describe("Dienstplanung Services (integration)", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Dienstplanung Pflegedienst",
        slug: "test-dienstplanung-ci",
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [member] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Anna",
        lastName: "Muster",
        employmentType: "vollzeit",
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

  describe("ShiftsService", () => {
    it("creates and retrieves a shift", async () => {
      const svc = new ShiftsService(TENANT_ID);
      const shift = await svc.create({
        staffId: STAFF_ID,
        shiftDate: "2026-05-12",
        shiftType: "morning",
        startTime: "07:00",
        endTime: "15:00",
        status: "draft",
      });
      expect(shift.id).toBeDefined();
      expect(shift.staffId).toBe(STAFF_ID);
      expect(shift.shiftType).toBe("morning");

      const found = await svc.getById(shift.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(shift.id);
    });

    it("lists shifts filtered by date range", async () => {
      const svc = new ShiftsService(TENANT_ID);
      await svc.create({
        staffId: STAFF_ID,
        shiftDate: "2026-06-01",
        shiftType: "afternoon",
        startTime: "15:00",
        endTime: "23:00",
        status: "draft",
      });
      await svc.create({
        staffId: STAFF_ID,
        shiftDate: "2026-07-01",
        shiftType: "morning",
        startTime: "07:00",
        endTime: "15:00",
        status: "draft",
      });

      const juneShifts = await svc.list({
        dateFrom: "2026-06-01",
        dateTo: "2026-06-30",
      });
      expect(
        juneShifts.every(
          (s) => s.shiftDate >= "2026-06-01" && s.shiftDate <= "2026-06-30",
        ),
      ).toBe(true);
    });

    it("lists shifts by month", async () => {
      const svc = new ShiftsService(TENANT_ID);
      const results = await svc.listByMonth(2026, 5);
      expect(results.every((s) => s.shiftDate.startsWith("2026-05"))).toBe(
        true,
      );
    });

    it("updates a shift status", async () => {
      const svc = new ShiftsService(TENANT_ID);
      const shift = await svc.create({
        staffId: STAFF_ID,
        shiftDate: "2026-05-20",
        shiftType: "evening",
        startTime: "15:00",
        endTime: "23:00",
        status: "draft",
      });

      const updated = await svc.update(shift.id, { status: "published" });
      expect(updated!.status).toBe("published");
    });

    it("soft deletes a shift", async () => {
      const svc = new ShiftsService(TENANT_ID);
      const shift = await svc.create({
        staffId: STAFF_ID,
        shiftDate: "2026-05-25",
        shiftType: "night",
        startTime: "23:00",
        endTime: "07:00",
        status: "draft",
      });

      await svc.softDelete(shift.id);
      const found = await svc.getById(shift.id);
      expect(found).toBeNull();
    });

    it("returns null for non-existent shift", async () => {
      const svc = new ShiftsService(TENANT_ID);
      const found = await svc.getById("00000000-0000-0000-0000-000000000000");
      expect(found).toBeNull();
    });
  });

  describe("TemplatesService", () => {
    it("creates and lists templates", async () => {
      const svc = new TemplatesService(TENANT_ID);
      const tpl = await svc.create({
        name: "Frühdienst NRW",
        shiftType: "morning",
        startTime: "06:30",
        endTime: "14:30",
        requiredQualifications: ["Pflegefachkraft"],
        isActive: true,
      });
      expect(tpl.id).toBeDefined();
      expect(tpl.name).toBe("Frühdienst NRW");

      const list = await svc.list();
      expect(list.some((t) => t.id === tpl.id)).toBe(true);
    });

    it("deactivates a template", async () => {
      const svc = new TemplatesService(TENANT_ID);
      const tpl = await svc.create({
        name: "Zu deaktivieren",
        shiftType: "night",
        startTime: "22:00",
        endTime: "06:00",
        isActive: true,
      });
      await svc.update(tpl.id, { isActive: false });

      const active = await svc.list(true);
      expect(active.some((t) => t.id === tpl.id)).toBe(false);
    });
  });

  describe("AvailabilityService", () => {
    it("creates and retrieves availability", async () => {
      const svc = new AvailabilityService(TENANT_ID);
      const avail = await svc.create({
        staffId: STAFF_ID,
        availabilityDate: "2026-05-01",
        availabilityType: "vacation",
      });
      expect(avail.id).toBeDefined();
      expect(avail.availabilityType).toBe("vacation");

      const found = await svc.getById(avail.id);
      expect(found!.staffId).toBe(STAFF_ID);
    });

    it("lists availability filtered by staff", async () => {
      const svc = new AvailabilityService(TENANT_ID);
      const list = await svc.list({ staffId: STAFF_ID });
      expect(list.every((a) => a.staffId === STAFF_ID)).toBe(true);
    });

    it("deletes availability", async () => {
      const svc = new AvailabilityService(TENANT_ID);
      const avail = await svc.create({
        staffId: STAFF_ID,
        availabilityDate: "2026-05-02",
        availabilityType: "sick",
      });
      await svc.delete(avail.id);
      const found = await svc.getById(avail.id);
      expect(found).toBeNull();
    });
  });

  describe("ConstraintsService", () => {
    it("creates and lists qualification constraints", async () => {
      const svc = new ConstraintsService(TENANT_ID);
      const constraint = await svc.create({
        shiftType: "morning",
        requiredQualification: "Pflegefachkraft",
        minCount: 1,
        maxCount: 3,
      });
      expect(constraint.id).toBeDefined();
      expect(constraint.requiredQualification).toBe("Pflegefachkraft");

      const list = await svc.list("morning");
      expect(list.some((c) => c.id === constraint.id)).toBe(true);
    });

    it("updates a constraint", async () => {
      const svc = new ConstraintsService(TENANT_ID);
      const c = await svc.create({
        shiftType: "afternoon",
        requiredQualification: "Hilfskraft",
        minCount: 2,
      });
      const updated = await svc.update(c.id, { minCount: 3 });
      expect(updated!.minCount).toBe(3);
    });
  });
});
