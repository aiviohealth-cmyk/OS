import {
  and,
  asTenantId,
  careInterruptions,
  createTenantDb,
  db,
  eq,
  kostentraeger,
  patients,
  sql,
  staff,
  tenants,
  tours,
  visits,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let TENANT_ID: TenantId;
let TEST_PATIENT_ID: string;
let TEST_VISIT_ID: string;
let tenantDb: ReturnType<typeof createTenantDb>;

describe("Care interruption filter in tour planning", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Test Pflegedienst Filter",
        slug: `test-care-interruption-filter-${Date.now()}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    tenantDb = await createTenantDb(TENANT_ID);

    const [kostentraegerRecord] = await tenantDb
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test Kostentraeger",
        type: "pflegekasse",
      })
      .returning();

    const [patient] = await tenantDb
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Test",
        lastName: "Patient",
        dateOfBirth: "1950-01-01",
        pflegeGrad: "pg2",
        kostentraegerId: kostentraegerRecord!.id,
        street: "Teststraße 1",
        houseNumber: "1",
        postalCode: "12345",
        city: "Teststadt",
      })
      .returning();
    TEST_PATIENT_ID = patient!.id;

    const [staffMember] = await tenantDb
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Test",
        lastName: "Staff",
        email: `test-staff-${Date.now()}@example.com`,
      })
      .returning();
    const STAFF_ID = staffMember!.id;

    const [tour] = await tenantDb
      .insert(tours)
      .values({
        tenantId: TENANT_ID,
        staffId: STAFF_ID,
        date: "2026-05-17",
        status: "draft",
      })
      .returning();

    const [visit] = await tenantDb
      .insert(visits)
      .values({
        tenantId: TENANT_ID,
        patientId: TEST_PATIENT_ID,
        staffId: STAFF_ID,
        scheduledAt: new Date("2026-05-17T10:00:00Z"),
        status: "scheduled",
      })
      .returning();
    TEST_VISIT_ID = visit!.id;
  });

  afterAll(async () => {
    await db.delete(careInterruptions).where(eq(careInterruptions.tenantId, TENANT_ID));
    await db.delete(visits).where(eq(visits.tenantId, TENANT_ID));
    await db.delete(tours).where(eq(tours.tenantId, TENANT_ID));
    await db.delete(staff).where(eq(staff.tenantId, TENANT_ID));
    await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
    await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  it("excludes visits for patients with active care interruption (end_date IS NULL)", async () => {
    const [interruption] = await tenantDb
      .insert(careInterruptions)
      .values({
        patientId: TEST_PATIENT_ID,
        tenantId: TENANT_ID,
        type: "KRANKENHAUS",
        startDate: "2026-05-01",
        endDate: null,
      })
      .returning();

    const result = await tenantDb
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, TENANT_ID),
          sql`NOT EXISTS (
            SELECT 1 FROM care_interruptions ci
            WHERE ci.patient_id = ${visits.patientId}
              AND ci.tenant_id = ${TENANT_ID}
              AND ci.start_date <= CURRENT_DATE
              AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
          )`
        )
      );

    expect(result.length).toBe(0);

    await db.delete(careInterruptions).where(eq(careInterruptions.id, interruption!.id));
  });

  it("excludes visits for patients with active care interruption (end_date in future)", async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);
    const futureDateStr = futureDate.toISOString().split("T")[0]!;
    const [interruption] = await tenantDb
      .insert(careInterruptions)
      .values({
        patientId: TEST_PATIENT_ID,
        tenantId: TENANT_ID,
        type: "REHABILITATION",
        startDate: "2026-05-01",
        endDate: futureDateStr,
      })
      .returning();

    const result = await tenantDb
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, TENANT_ID),
          sql`NOT EXISTS (
            SELECT 1 FROM care_interruptions ci
            WHERE ci.patient_id = ${visits.patientId}
              AND ci.tenant_id = ${TENANT_ID}
              AND ci.start_date <= CURRENT_DATE
              AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
          )`
        )
      );

    expect(result.length).toBe(0);

    await db.delete(careInterruptions).where(eq(careInterruptions.id, interruption!.id));
  });

  it("includes visits for patients without active interruption (expired)", async () => {
    const [interruption] = await tenantDb
      .insert(careInterruptions)
      .values({
        patientId: TEST_PATIENT_ID,
        tenantId: TENANT_ID,
        type: "URLAUB_KLIENT",
        startDate: "2026-04-01",
        endDate: "2026-04-30",
      })
      .returning();

    const result = await tenantDb
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, TENANT_ID),
          sql`NOT EXISTS (
            SELECT 1 FROM care_interruptions ci
            WHERE ci.patient_id = ${visits.patientId}
              AND ci.tenant_id = ${TENANT_ID}
              AND ci.start_date <= CURRENT_DATE
              AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
          )`
        )
      );

    expect(result.length).toBe(1);
    expect(result[0].id).toBe(TEST_VISIT_ID);

    await db.delete(careInterruptions).where(eq(careInterruptions.id, interruption!.id));
  });

  it("includes visits for patients with future interruption (not started)", async () => {
    const futureStart = new Date();
    futureStart.setDate(futureStart.getDate() + 7);
    const futureEnd = new Date();
    futureEnd.setDate(futureEnd.getDate() + 37);
    const futureStartStr = futureStart.toISOString().split("T")[0]!;
    const futureEndStr = futureEnd.toISOString().split("T")[0]!;
    const [interruption] = await tenantDb
      .insert(careInterruptions)
      .values({
        patientId: TEST_PATIENT_ID,
        tenantId: TENANT_ID,
        type: "KURZZEITPFLEGE",
        startDate: futureStartStr,
        endDate: futureEndStr,
      })
      .returning();

    const result = await tenantDb
      .select()
      .from(visits)
      .where(
        and(
          eq(visits.tenantId, TENANT_ID),
          sql`NOT EXISTS (
            SELECT 1 FROM care_interruptions ci
            WHERE ci.patient_id = ${visits.patientId}
              AND ci.tenant_id = ${TENANT_ID}
              AND ci.start_date <= CURRENT_DATE
              AND (ci.end_date IS NULL OR ci.end_date > CURRENT_DATE)
          )`
        )
      );

    expect(result.length).toBe(1);
    expect(result[0].id).toBe(TEST_VISIT_ID);

    await db.delete(careInterruptions).where(eq(careInterruptions.id, interruption!.id));
  });
});
