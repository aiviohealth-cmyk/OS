import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import {
  db,
  createTenantDb,
  asTenantId,
  tenants,
  tiKimNachrichten,
  evoVerordnungen,
  patients,
  kostentraeger,
  eq,
} from "@aivio/db";
import type { TenantId } from "@aivio/db";
import { processKimNachrichtForEvo } from "../evo/kim-evo-processor.js";
import { EvoService } from "../services/evo.js";

let TENANT_ID: TenantId;
let tenantDb: Awaited<ReturnType<typeof createTenantDb>>;
let kimNachrichtId: string;
let patientId: string;
let kostentraegerId: string;

const SAMPLE_KVNR = "A123456789";

const SAMPLE_FHIR_BUNDLE = {
  resourceType: "Bundle",
  id: "evo-test-bundle",
  meta: {
    profile: ["https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_HM|1.0"],
  },
  entry: [
    {
      resource: {
        resourceType: "Composition",
        date: "2026-03-01",
      },
    },
    {
      resource: {
        resourceType: "Patient",
        identifier: [
          {
            type: { coding: [{ code: "GKV" }] },
            system: "http://fhir.de/sid/gkv/kvid-10",
            value: SAMPLE_KVNR,
          },
        ],
      },
    },
    {
      resource: {
        resourceType: "Practitioner",
        identifier: [
          { type: { coding: [{ code: "LANR" }] }, value: "123456789" },
          { type: { coding: [{ code: "BSNR" }] }, value: "987654321" },
        ],
        name: [{ text: "Dr. Testärztin" }],
      },
    },
    {
      resource: {
        resourceType: "ServiceRequest",
        occurrencePeriod: { end: "2026-09-30" },
      },
    },
  ],
};

describe("KIM-eVO Processor", () => {
  beforeAll(async () => {
    const runId = crypto.randomUUID().slice(0, 8);
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "eVO Test Pflegedienst",
        slug: `evo-test-ci-${runId}`,
        bundesland: "NRW",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);
    tenantDb = await createTenantDb(TENANT_ID);

    // Create a kostentraeger and patient with the KVNR used in the FHIR bundle
    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "AOK Test",
        type: "pflegekasse",
        ikNummer: "700000001",
      })
      .returning({ id: kostentraeger.id });
    kostentraegerId = kt!.id;

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Erika",
        lastName: "Musterfrau",
        dateOfBirth: "1945-06-15",
        gender: "female",
        pflegeGrad: "pg2",
        kostentraegerId,
        street: "Musterstraße",
        houseNumber: "1",
        postalCode: "40210",
        city: "Düsseldorf",
        versichertenNummer: SAMPLE_KVNR,
      } as any)
      .returning({ id: patients.id });
    patientId = patient!.id;

    // Create a KIM inbound message with a FHIR attachment
    const payload = JSON.stringify(SAMPLE_FHIR_BUNDLE);
    const s3Key = "test/evo-bundle.json";
    const [nachricht] = await tenantDb
      .insert(tiKimNachrichten)
      .values({
        id: crypto.randomUUID(),
        tenantId: TENANT_ID,
        richtung: "inbound",
        status: "pending",
        absenderKim: "arztpraxis@kim.test.de",
        empfaengerKim: "pflegedienst@kim.test.de",
        betreff: "eVO Hilfsmittelverordnung",
        nachrichtBody: "",
        anhaenge: [
          {
            dateiname: "verordnung.json",
            mimeType: "application/fhir+json",
            s3Key,
          },
        ],
        sendeVersucheAnzahl: 0,
      } as any)
      .returning({ id: tiKimNachrichten.id });
    kimNachrichtId = nachricht!.id;
  });

  afterAll(async () => {
    if (TENANT_ID) {
      await db
        .delete(evoVerordnungen)
        .where(eq(evoVerordnungen.tenantId, TENANT_ID));
      await db
        .delete(tiKimNachrichten)
        .where(eq(tiKimNachrichten.tenantId, TENANT_ID));
      await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
      await db
        .delete(kostentraeger)
        .where(eq(kostentraeger.tenantId, TENANT_ID));
      await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
    }
  });

  describe("processKimNachrichtForEvo", () => {
    it("skips a message whose subject/attachments don't look like eVO", async () => {
      const [irrelevantMsg] = await tenantDb
        .insert(tiKimNachrichten)
        .values({
          id: crypto.randomUUID(),
          tenantId: TENANT_ID,
          richtung: "inbound",
          status: "pending",
          absenderKim: "praxis@kim.test.de",
          empfaengerKim: "pflege@kim.test.de",
          betreff: "Terminbestätigung",
          nachrichtBody: "Termin am Montag",
          anhaenge: null,
          sendeVersucheAnzahl: 0,
        } as any)
        .returning();

      const result = await processKimNachrichtForEvo(
        TENANT_ID,
        irrelevantMsg!,
        new Map(),
      );
      expect(result.skipped).toBe(true);
      expect(result.reason).toBe("not_evo");
    });

    it("creates an eVO record from a FHIR attachment payload", async () => {
      const nachricht = await tenantDb.query.tiKimNachrichten.findFirst({
        where: eq(tiKimNachrichten.id, kimNachrichtId),
      });
      expect(nachricht).toBeDefined();

      const payload = JSON.stringify(SAMPLE_FHIR_BUNDLE);
      const s3Key = "test/evo-bundle.json";
      const payloads = new Map([[s3Key, payload]]);

      const result = await processKimNachrichtForEvo(
        TENANT_ID,
        nachricht!,
        payloads,
      );
      expect(result.skipped).toBe(false);
      expect(result.evoId).toBeTruthy();

      const evo = await tenantDb.query.evoVerordnungen.findFirst({
        where: eq(evoVerordnungen.id, result.evoId!),
      });
      expect(evo).toBeDefined();
      expect(evo!.verordnungstyp).toBe("hilfsmittel");
      expect(evo!.status).toBe("eingegangen");
      expect(evo!.versichertenNummer).toBe(SAMPLE_KVNR);
      expect(evo!.patientId).toBe(patientId);
      expect(evo!.arztLanr).toBe("123456789");
      expect(evo!.arztBsnr).toBe("987654321");
      expect(evo!.arztName).toBe("Dr. Testärztin");
      expect(evo!.fhirBundleId).toBe("evo-test-bundle");
      expect(evo!.kimNachrichtId).toBe(kimNachrichtId);
      expect(evo!.gueltigBis).toBeInstanceOf(Date);
    });

    it("skips XML FHIR attachment with reason xml_fhir_not_supported", async () => {
      const [xmlMsg] = await tenantDb
        .insert(tiKimNachrichten)
        .values({
          id: crypto.randomUUID(),
          tenantId: TENANT_ID,
          richtung: "inbound",
          status: "pending",
          absenderKim: "arztpraxis-alt@kim.test.de",
          empfaengerKim: "pflege@kim.test.de",
          betreff: "eVO Hilfsmittelverordnung",
          nachrichtBody: "",
          anhaenge: [
            {
              dateiname: "verordnung.xml",
              mimeType: "application/fhir+xml",
              s3Key: "test/evo-bundle.xml",
            },
          ],
          sendeVersucheAnzahl: 0,
        } as any)
        .returning();

      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const result = await processKimNachrichtForEvo(
        TENANT_ID,
        xmlMsg!,
        new Map(),
      );
      warnSpy.mockRestore();

      expect(result.skipped).toBe(true);
      expect(result.reason).toBe("xml_fhir_not_supported");
    });

    it("skips re-processing the same KIM message (deduplication)", async () => {
      const nachricht = await tenantDb.query.tiKimNachrichten.findFirst({
        where: eq(tiKimNachrichten.id, kimNachrichtId),
      });
      const payload = JSON.stringify(SAMPLE_FHIR_BUNDLE);
      const payloads = new Map([["test/evo-bundle.json", payload]]);

      const result = await processKimNachrichtForEvo(
        TENANT_ID,
        nachricht!,
        payloads,
      );
      expect(result.skipped).toBe(true);
      expect(result.reason).toBe("already_processed");
    });

    it("uses inline FHIR body when no attachment payload is provided", async () => {
      const [inlineMsg] = await tenantDb
        .insert(tiKimNachrichten)
        .values({
          id: crypto.randomUUID(),
          tenantId: TENANT_ID,
          richtung: "inbound",
          status: "pending",
          absenderKim: "arzt@kim.test.de",
          empfaengerKim: "pflege@kim.test.de",
          betreff: "eVO Heilmittelverordnung",
          nachrichtBody: JSON.stringify({
            ...SAMPLE_FHIR_BUNDLE,
            id: "inline-bundle",
            meta: {
              profile: [
                "https://fhir.kbv.de/StructureDefinition/KBV_PR_MIO_Heilmittel|1.0",
              ],
            },
          }),
          anhaenge: null,
          sendeVersucheAnzahl: 0,
        } as any)
        .returning();

      const result = await processKimNachrichtForEvo(
        TENANT_ID,
        inlineMsg!,
        new Map(),
      );
      expect(result.skipped).toBe(false);
      expect(result.evoId).toBeTruthy();

      const evo = await tenantDb.query.evoVerordnungen.findFirst({
        where: eq(evoVerordnungen.id, result.evoId!),
      });
      expect(evo!.verordnungstyp).toBe("heilmittel");
      expect(evo!.fhirBundleId).toBe("inline-bundle");
    });
  });

  describe("EvoService", () => {
    it("lists eVOs with total count", async () => {
      const svc = new EvoService(TENANT_ID);
      const result = await svc.list(tenantDb);
      expect(result.total).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(result.data)).toBe(true);
    });

    it("filters by status=eingegangen", async () => {
      const svc = new EvoService(TENANT_ID);
      const result = await svc.list(tenantDb, { status: "eingegangen" });
      expect(result.data.every((e) => e.status === "eingegangen")).toBe(true);
    });

    it("filters by verordnungstyp=hilfsmittel", async () => {
      const svc = new EvoService(TENANT_ID);
      const result = await svc.list(tenantDb, {
        verordnungstyp: "hilfsmittel",
      });
      expect(result.data.every((e) => e.verordnungstyp === "hilfsmittel")).toBe(
        true,
      );
    });

    it("listByPatient returns eVOs for specific patient", async () => {
      const svc = new EvoService(TENANT_ID);
      const evos = await svc.listByPatient(tenantDb, patientId);
      expect(evos.length).toBeGreaterThanOrEqual(1);
      expect(evos.every((e) => e.patientId === patientId)).toBe(true);
    });

    it("findById returns the correct eVO", async () => {
      const svc = new EvoService(TENANT_ID);
      const all = await svc.list(tenantDb);
      const first = all.data[0]!;
      const found = await svc.findById(tenantDb, first.id);
      expect(found).not.toBeNull();
      expect(found!.id).toBe(first.id);
    });

    it("findById returns null for unknown ID", async () => {
      const svc = new EvoService(TENANT_ID);
      expect(
        await svc.findById(tenantDb, "00000000-0000-0000-0000-000000000000"),
      ).toBeNull();
    });

    it("updateStatus advances eVO to bearbeitet and records userId", async () => {
      const svc = new EvoService(TENANT_ID);
      const all = await svc.list(tenantDb, { status: "eingegangen" });
      const evo = all.data[0]!;

      const updated = await svc.updateStatus(
        tenantDb,
        evo.id,
        "bearbeitet",
        "user-test-id",
        "Geprüft",
      );
      expect(updated).not.toBeNull();
      expect(updated!.status).toBe("bearbeitet");
      expect(updated!.bearbeitetVon).toBe("user-test-id");
      expect(updated!.bearbeitetAm).toBeInstanceOf(Date);
      expect(updated!.notizen).toBe("Geprüft");
    });

    it("updateStatus advances eVO to abgerechnet and sets abgerechnetAm", async () => {
      const svc = new EvoService(TENANT_ID);
      const all = await svc.list(tenantDb, { status: "bearbeitet" });
      const evo = all.data[0]!;

      const updated = await svc.updateStatus(
        tenantDb,
        evo.id,
        "abgerechnet",
        "user-test-id",
      );
      expect(updated!.status).toBe("abgerechnet");
      expect(updated!.abgerechnetAm).toBeInstanceOf(Date);
    });

    it("markExpiredBatch marks only eingegangen eVOs past gueltigBis as abgelaufen", async () => {
      const svc = new EvoService(TENANT_ID);
      // Insert an expired eVO directly
      await tenantDb.insert(evoVerordnungen).values({
        tenantId: TENANT_ID,
        verordnungstyp: "hkp",
        status: "eingegangen",
        fhirBundleId: "expired-bundle",
        gueltigBis: new Date("2020-01-01"), // way in the past
      } as any);

      const count = await svc.markExpiredBatch(tenantDb);
      expect(count).toBeGreaterThanOrEqual(1);

      const expiredEvos = await svc.list(tenantDb, { status: "abgelaufen" });
      expect(expiredEvos.total).toBeGreaterThanOrEqual(1);
    });
  });
});
