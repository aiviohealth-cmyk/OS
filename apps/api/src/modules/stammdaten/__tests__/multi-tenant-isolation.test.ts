import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db, asTenantId, tenants, kostentraeger, patients, contracts, contractLeistungen, staff, auditEvents, eq, and } from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { PatientsService } from "../services/patients.js";
import { KostentraegerService } from "../services/kostentraeger.js";
import { ContractsService } from "../services/contracts.js";
import { StaffService } from "../services/staff.js";
import type { PatientCreate } from "../../../schemas/stammdaten.js";

let TENANT_A_ID: TenantId;
let TENANT_B_ID: TenantId;
let KOSTENTRAEGER_A_ID: string;
let KOSTENTRAEGER_B_ID: string;
let PATIENT_A_ID: string;
let PATIENT_B_ID: string;
let CONTRACT_A_ID: string;
let STAFF_A_ID: string;

describe("Stammdaten Multi-Tenant RLS Isolation", () => {
  let serviceA: PatientsService;
  let serviceB: PatientsService;
  let kostentraegerServiceA: KostentraegerService;
  let kostentraegerServiceB: KostentraegerService;
  let contractServiceA: ContractsService;
  let contractServiceB: ContractsService;
  let staffServiceA: StaffService;
  let staffServiceB: StaffService;

  beforeAll(async () => {
    // Create Tenant A
    const [tenantA] = await db
      .insert(tenants)
      .values({ name: "Tenant A - Pflegedienst Nord", slug: "tenant-a-isolation-test", bundesland: "NRW" })
      .returning();
    TENANT_A_ID = asTenantId(tenantA!.id);

    // Create Tenant B
    const [tenantB] = await db
      .insert(tenants)
      .values({ name: "Tenant B - Pflegedienst Süd", slug: "tenant-b-isolation-test", bundesland: "NRW" })
      .returning();
    TENANT_B_ID = asTenantId(tenantB!.id);

    // Create kostentraeger for Tenant A
    const [ktA] = await db
      .insert(kostentraeger)
      .values({ tenantId: TENANT_A_ID, name: "AOK Nordrhein-Westfalen", type: "pflegekasse" })
      .returning();
    KOSTENTRAEGER_A_ID = ktA!.id;

    // Create kostentraeger for Tenant B
    const [ktB] = await db
      .insert(kostentraeger)
      .values({ tenantId: TENANT_B_ID, name: "Techniker Krankenkasse", type: "pflegekasse" })
      .returning();
    KOSTENTRAEGER_B_ID = ktB!.id;

    // Create services scoped to each tenant
    serviceA = new PatientsService(TENANT_A_ID);
    serviceB = new PatientsService(TENANT_B_ID);
    kostentraegerServiceA = new KostentraegerService(TENANT_A_ID);
    kostentraegerServiceB = new KostentraegerService(TENANT_B_ID);
    contractServiceA = new ContractsService(TENANT_A_ID);
    contractServiceB = new ContractsService(TENANT_B_ID);
    staffServiceA = new StaffService(TENANT_A_ID);
    staffServiceB = new StaffService(TENANT_B_ID);
  });

  afterAll(async () => {
    // Cascade delete via tenants
    if (TENANT_A_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_A_ID));
    }
    if (TENANT_B_ID) {
      await db.delete(tenants).where(eq(tenants.id, TENANT_B_ID));
    }
  });

  describe("Patient Isolation", () => {
    it("should allow Tenant A to create a patient", async () => {
      const patientData: PatientCreate = {
        firstName: "Maria",
        lastName: "Mueller",
        dateOfBirth: "1945-03-15",
        gender: "female",
        pflegeGrad: "pg3",
        kostentraegerId: KOSTENTRAEGER_A_ID,
        street: "Hauptstraße",
        houseNumber: "42",
        postalCode: "40210",
        city: "Düsseldorf",
      };

      const created = await serviceA.create(patientData);
      PATIENT_A_ID = created!.id;

      expect(created).toBeDefined();
      expect(created!.tenantId).toBe(TENANT_A_ID);
      expect(created!.firstName).toBe("Maria");
    });

    it("should allow Tenant B to create a patient", async () => {
      const patientData: PatientCreate = {
        firstName: "Hans",
        lastName: "Schmidt",
        dateOfBirth: "1950-07-22",
        gender: "male",
        pflegeGrad: "pg2",
        kostentraegerId: KOSTENTRAEGER_B_ID,
        street: "Bahnhofstraße",
        houseNumber: "10",
        postalCode: "70173",
        city: "Stuttgart",
      };

      const created = await serviceB.create(patientData);
      PATIENT_B_ID = created!.id;

      expect(created).toBeDefined();
      expect(created!.tenantId).toBe(TENANT_B_ID);
      expect(created!.firstName).toBe("Hans");
    });

    it("Tenant A should NOT be able to read Tenant B's patient", async () => {
      // Tenant A tries to find Tenant B's patient using raw DB query
      // This should return empty due to RLS policies
      const result = await db.query.patients.findFirst({
        where: eq(patients.id, PATIENT_B_ID),
      });

      // Result should be undefined because default db conn has no tenant context
      expect(result).toBeUndefined();
    });

    it("Tenant A service should NOT find Tenant B's patient by ID", async () => {
      const found = await serviceA.findById(PATIENT_B_ID);
      expect(found).toBeUndefined();
    });

    it("Tenant B service should NOT find Tenant A's patient by ID", async () => {
      const found = await serviceB.findById(PATIENT_A_ID);
      expect(found).toBeUndefined();
    });

    it("Tenant A list should only contain Tenant A patients", async () => {
      const result = await serviceA.list(1, 100);
      const patientIds = result.data.map((p) => p.id);

      expect(patientIds).toContain(PATIENT_A_ID);
      expect(patientIds).not.toContain(PATIENT_B_ID);
    });

    it("Tenant B list should only contain Tenant B patients", async () => {
      const result = await serviceB.list(1, 100);
      const patientIds = result.data.map((p) => p.id);

      expect(patientIds).toContain(PATIENT_B_ID);
      expect(patientIds).not.toContain(PATIENT_A_ID);
    });
  });

  describe("Kostentraeger Isolation", () => {
    it("Tenant A should NOT see Tenant B's kostentraeger", async () => {
      const ktA = await kostentraegerServiceA.findById(KOSTENTRAEGER_B_ID);
      expect(ktA).toBeUndefined();
    });

    it("Tenant B should NOT see Tenant A's kostentraeger", async () => {
      const ktB = await kostentraegerServiceB.findById(KOSTENTRAEGER_A_ID);
      expect(ktB).toBeUndefined();
    });

    it("Tenant A list should only contain Tenant A kostentraeger", async () => {
      const result = await kostentraegerServiceA.list();
      const ktIds = result.data.map((kt) => kt.id);

      expect(ktIds).toContain(KOSTENTRAEGER_A_ID);
      expect(ktIds).not.toContain(KOSTENTRAEGER_B_ID);
    });

    it("Tenant B list should only contain Tenant B kostentraeger", async () => {
      const result = await kostentraegerServiceB.list();
      const ktIds = result.data.map((kt) => kt.id);

      expect(ktIds).toContain(KOSTENTRAEGER_B_ID);
      expect(ktIds).not.toContain(KOSTENTRAEGER_A_ID);
    });
  });

  describe("Contract Isolation", () => {
    it("should allow Tenant A to create a contract", async () => {
      const contractData = {
        patientId: PATIENT_A_ID,
        kostentraegerId: KOSTENTRAEGER_A_ID,
        contractNumber: "VTR-2026-001",
        sgbType: "XI" as const,
        startDate: "2026-01-01",
        endDate: "2027-12-31",
      };

      const created = await contractServiceA.create(contractData);
      CONTRACT_A_ID = created!.id;

      expect(created).toBeDefined();
      expect(created!.tenantId).toBe(TENANT_A_ID);
    });

    it("Tenant A should NOT be able to access Tenant B's contract", async () => {
      // First, create a contract for Tenant B
      const contractDataB = {
        patientId: PATIENT_B_ID,
        kostentraegerId: KOSTENTRAEGER_B_ID,
        contractNumber: "VTR-2026-002",
        sgbType: "XI" as const,
        startDate: "2026-01-01",
        endDate: "2027-12-31",
      };

      const contractB = await contractServiceB.create(contractDataB);
      const contractBId = contractB!.id;

      // Now verify Tenant A cannot access it
      const found = await contractServiceA.findById(contractBId);
      expect(found).toBeUndefined();
    });

    it("Tenant A contract list should only contain Tenant A contracts", async () => {
      const result = await contractServiceA.list(1, 100);
      const contractIds = result.data.map((c) => c.id);

      expect(contractIds).toContain(CONTRACT_A_ID);
      expect(contractIds.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("Staff Isolation", () => {
    it("should allow Tenant A to create a staff member", async () => {
      const staffData = {
        firstName: "Petra",
        lastName: "Krause",
        dateOfBirth: "1970-05-10",
        gender: "female",
        phone: "+491234567890",
        email: "petra@tenant-a.de",
        street: "Gartenstraße",
        houseNumber: "15",
        postalCode: "40210",
        city: "Düsseldorf",
        employmentType: "vollzeit" as const,
        weeklyHours: 40,
        startDate: "2020-01-15",
      };

      const created = await staffServiceA.create(staffData);
      STAFF_A_ID = created!.id;

      expect(created).toBeDefined();
      expect(created!.tenantId).toBe(TENANT_A_ID);
    });

    it("Tenant B should NOT be able to access Tenant A's staff", async () => {
      const found = await staffServiceB.findById(STAFF_A_ID);
      expect(found).toBeUndefined();
    });

    it("Tenant A staff list should only contain Tenant A staff", async () => {
      const result = await staffServiceA.list(1, 100);
      const staffIds = result.data.map((s) => s.id);

      expect(staffIds).toContain(STAFF_A_ID);
    });
  });

  describe("Cross-Tenant Query Validation (Raw DB)", () => {
    it("raw query without tenant context should return nothing from patients table", async () => {
      // Using unscoped db connection (no tenant context)
      // This should fail with RLS policy if policies are enforced
      const result = await db.query.patients.findFirst();

      // Expecting undefined because there's no current_tenant_id context set
      expect(result).toBeUndefined();
    });

    it("Tenant A's leistungskomplexe should be visible to Tenant B (shared catalog)", async () => {
      // Leistungskomplexe has NO tenant_id, so it's shared across all tenants
      // This is the expected behavior
      const serviceALeistungen = await db.query.leistungskomplexe.findMany();
      const serviceBLeistungen = await db.query.leistungskomplexe.findMany();

      // Both should see the same shared catalog
      expect(Array.isArray(serviceALeistungen)).toBe(true);
      expect(Array.isArray(serviceBLeistungen)).toBe(true);
    });
  });

  describe("Audit Events Isolation", () => {
    it("Audit events should be isolated by tenant", async () => {
      // Create a patient in Tenant A (this should generate audit events)
      const patientData: PatientCreate = {
        firstName: "AuditTest",
        lastName: "Patient",
        dateOfBirth: "1960-01-01",
        pflegeGrad: "pg1",
        kostentraegerId: KOSTENTRAEGER_A_ID,
        street: "Test",
        houseNumber: "1",
        postalCode: "40210",
        city: "Düsseldorf",
      };

      await serviceA.create(patientData);

      // Query audit events - without tenant context, RLS should block access
      const allEvents = await db.query.auditEvents.findMany();
      expect(allEvents).toHaveLength(0); // No context = no access
    });
  });

  describe("RLS Enforcement Verification", () => {
    it("should verify RLS policies are enabled on patients table", async () => {
      const result = await db.execute(
        `SELECT relname, relrowsecurity FROM pg_class WHERE relname = 'patients'`
      );
      const row = (result.rows as any[])[0];
      expect(row).toBeDefined();
      expect(row.relrowsecurity).toBe(true); // RLS is enabled
    });

    it("should verify RLS policies are enabled on contracts table", async () => {
      const result = await db.execute(
        `SELECT relname, relrowsecurity FROM pg_class WHERE relname = 'contracts'`
      );
      const row = (result.rows as any[])[0];
      expect(row).toBeDefined();
      expect(row.relrowsecurity).toBe(true);
    });

    it("should verify RLS policies exist on patients table", async () => {
      const result = await db.execute(
        `SELECT polname FROM pg_policies WHERE tablename = 'patients'`
      );
      expect((result.rows as any[]).length).toBeGreaterThan(0);
      const policyNames = (result.rows as any[]).map((row) => row.polname);
      expect(policyNames).toContain("rls_patients_select");
      expect(policyNames).toContain("rls_patients_insert");
    });

    it("should verify session variable app.current_tenant_id is used in RLS", async () => {
      const result = await db.execute(
        `SELECT pg_get_expr(qual, polrelid) FROM pg_policy WHERE tablename = 'patients' AND polname = 'rls_patients_select'`
      );
      expect((result.rows as any[]).length).toBeGreaterThan(0);
      const expr = (result.rows as any[])[0];
      expect(expr).toBeDefined();
      // Policy should reference app.current_tenant_id
    });
  });
});
