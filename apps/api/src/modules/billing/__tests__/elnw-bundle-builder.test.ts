import {
  and,
  asTenantId,
  billingClaims,
  billingPeriods,
  billingPositions,
  db,
  elnwBundles,
  elnwSubmissions,
  eq,
  kostentraeger,
  leistungskomplexe,
  patients,
  serviceRecords,
  staff,
  tenants,
} from "@orai/db";
import type { TenantId } from "@orai/db";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ElnwBundleBuilder } from "../services/elnw-bundle-builder.js";
import type { ContainerInput } from "../services/elnw-bundle-builder.js";
import type { EdifactExportInput } from "../services/edifact-encoder.js";
import type { ElnwXmlResult } from "../services/elnw-generator.js";

let TENANT_ID: TenantId;
let CLAIM_ID: string;
let PERIOD_ID: string;
const bundleBuilder = new ElnwBundleBuilder();

function makeElnwDoc(overrides?: Partial<ElnwXmlResult>): ElnwXmlResult {
  return {
    xml: '<?xml version="1.0" encoding="UTF-8"?><ELNW xmlns="http://www.gkv-datenaustausch.de/schemas/elnw/6.4"><Nutzdaten><Leistungsnachweis><Gesamtbetrag>50.00</Gesamtbetrag></Leistungsnachweis></Nutzdaten></ELNW>',
    leistungserbringerIk: "111222333",
    kostentraegerIk: "102111222",
    versichertenNummer: "M123456789",
    leistungszeitraumVon: "2026-04-01",
    leistungszeitraumBis: "2026-04-30",
    gesamtbetragCents: 5000,
    ...overrides,
  };
}

function makeMinimalEdifactInput(): EdifactExportInput {
  return {
    claims: [
      {
        claimId: "claim-test-1",
        config: {
          senderIK: "111222333",
          receiverIK: "102111222",
          senderName: "Pflegedienst Test",
          receiverName: "DAK NRW",
          billingPeriod: "202604",
          creationDate: "20260415",
          patient: {
            lastName: "Müller",
            firstName: "Gerta",
            dateOfBirth: "1942-03-15",
            versichertenNummer: "M123456789",
            street: "Hauptstraße",
            houseNumber: "12",
            postalCode: "40210",
            city: "Düsseldorf",
          },
        },
        positions: [
          {
            lkNumber: "LK21",
            quantity: 2,
            unitCents: 2500,
            performedAt: new Date("2026-04-10T08:00:00Z"),
          },
        ],
      },
    ],
  };
}

describe("ElnwBundleBuilder", () => {
  beforeAll(async () => {
    const [tenant] = await db
      .insert(tenants)
      .values({
        name: "Pflegedienst Bundle Test",
        slug: "test-bundle-ci",
        bundesland: "NRW",
        ikNummer: "111222333",
      })
      .returning();
    TENANT_ID = asTenantId(tenant!.id);

    const [kt] = await db
      .insert(kostentraeger)
      .values({
        tenantId: TENANT_ID,
        name: "Test DAK NRW Bundle",
        type: "pflegekasse",
        ikNummer: "102111222",
      })
      .returning();

    const [patient] = await db
      .insert(patients)
      .values({
        tenantId: TENANT_ID,
        firstName: "Gerta",
        lastName: "Müller",
        dateOfBirth: "1942-03-15",
        gender: "female",
        pflegeGrad: "pg3",
        kostentraegerId: kt!.id,
        versichertenNummer: "M123456789",
        street: "Hauptstraße",
        houseNumber: "12",
        postalCode: "40210",
        city: "Düsseldorf",
      })
      .returning();

    const [staffMember] = await db
      .insert(staff)
      .values({
        tenantId: TENANT_ID,
        firstName: "Sabine",
        lastName: "Koch",
        qualifications: ["altenpflege"],
      })
      .returning();

    const [lk] = await db
      .insert(leistungskomplexe)
      .values({
        bundesland: "NRW",
        lkNumber: "LK21",
        name: "Grundpflege",
        sgbType: "XI",
        basePriceCents: 2500,
        timeMinutes: 30,
        validFrom: "2026-01-01",
      })
      .onConflictDoNothing()
      .returning();
    const lkId =
      lk?.id ??
      (await db
        .select({ id: leistungskomplexe.id })
        .from(leistungskomplexe)
        .where(and(eq(leistungskomplexe.lkNumber, "LK21"), eq(leistungskomplexe.bundesland, "NRW")))
        .then((r) => r[0]!.id));

    const [period] = await db
      .insert(billingPeriods)
      .values({
        tenantId: TENANT_ID,
        year: 2026,
        month: 4,
        status: "closed",
      })
      .returning();
    PERIOD_ID = period!.id;

    const [sr] = await db
      .insert(serviceRecords)
      .values({
        tenantId: TENANT_ID,
        patientId: patient!.id,
        staffId: staffMember!.id,
        lkId,
        performedAt: new Date("2026-04-10T08:00:00Z"),
        durationMinutes: 30,
        status: "confirmed",
      })
      .returning();

    const [claim] = await db
      .insert(billingClaims)
      .values({
        tenantId: TENANT_ID,
        billingPeriodId: PERIOD_ID,
        patientId: patient!.id,
        kostentraegerIk: kt!.ikNummer,
        kostentraegerName: kt!.name,
        totalCents: 5000,
        status: "validated",
      })
      .returning();
    CLAIM_ID = claim!.id;

    await db.insert(billingPositions).values({
      claimId: CLAIM_ID,
      serviceRecordId: sr!.id,
      lkId,
      quantity: 2,
      unitCents: 2500,
      totalCents: 5000,
    });
  });

  afterAll(async () => {
    await db.delete(elnwBundles).where(eq(elnwBundles.tenantId, TENANT_ID));
    await db.delete(elnwSubmissions).where(eq(elnwSubmissions.tenantId, TENANT_ID));
    await db.delete(billingPositions).where(eq(billingPositions.claimId, CLAIM_ID));
    await db.delete(billingClaims).where(eq(billingClaims.tenantId, TENANT_ID));
    await db.delete(serviceRecords).where(eq(serviceRecords.tenantId, TENANT_ID));
    await db.delete(billingPeriods).where(eq(billingPeriods.tenantId, TENANT_ID));
    await db.delete(patients).where(eq(patients.tenantId, TENANT_ID));
    await db.delete(staff).where(eq(staff.tenantId, TENANT_ID));
    await db.delete(kostentraeger).where(eq(kostentraeger.tenantId, TENANT_ID));
    await db.delete(tenants).where(eq(tenants.id, TENANT_ID));
  });

  describe("build() — Container-XML generation", () => {
    it("produces valid Container-XML with TA1_6.4.0 namespace", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain(
        'xmlns="http://www.gkv-datenaustausch.de/schemas/container/6.4"'
      );
      expect(result.xml).toContain("<Version>6.4</Version>");
      expect(result.xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    });

    it("includes Kopf metadata with sender/receiver/date", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain("<Absender>111222333</Absender>");
      expect(result.xml).toContain("<Empfaenger>102111222</Empfaenger>");
      expect(result.xml).toContain("<Erstellungsdatum>");
      const dateMatch = result.xml.match(/<Erstellungsdatum>(\d{8})<\/Erstellungsdatum>/);
      expect(dateMatch).not.toBeNull();
      expect(dateMatch![1]).toMatch(/^\d{8}$/);
    });

    it("embeds EDIFACT content in CDATA section", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain("<![CDATA[");
      expect(result.xml).toContain("UNB+UNOC:3+111222333+102111222");
      expect(result.xml).toContain("]]>");
    });

    it("encodes eLNW documents as Base64 in <Dokument> elements", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain('<eLNW-Dokumente anzahl="1">');
      expect(result.xml).toContain("<Dokument fileName=");
      expect(result.xml).toContain('ik="111222333"');
      const docMatch = result.xml.match(/<Dokument fileName="([^"]+)" ik="111222333">/);
      expect(docMatch).not.toBeNull();
      expect(docMatch![1]).toContain("ELNW_111222333_102111222_20260401_20260430");
    });

    it("handles multiple eLNW documents", () => {
      const doc1 = makeElnwDoc();
      const doc2 = makeElnwDoc({
        leistungszeitraumVon: "2026-04-15",
        leistungszeitraumBis: "2026-04-15",
      });
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc1, doc2],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain('<eLNW-Dokumente anzahl="2">');
      const docMatches = result.xml.match(/<Dokument fileName="/g);
      expect(docMatches).toHaveLength(2);
    });

    it("generates SHA256 checksum over full XML", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.checksum).toMatch(/^[0-9a-f]{64}$/);
    });

    it("computes deterministic checksum for identical input", () => {
      // Freeze time so both build() calls produce the same timestamp in the XML
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-04-01T10:00:00.000Z"));
      try {
        const doc = makeElnwDoc();
        const input: ContainerInput = {
          tenantId: TENANT_ID,
          senderIK: "111222333",
          senderName: "Pflegedienst Test",
          receiverIK: "102111222",
          receiverName: "DAK NRW",
          billingPeriod: { year: 2026, month: 4 },
          edifactData: makeMinimalEdifactInput(),
          elnwDocuments: [doc],
        };

        const result1 = bundleBuilder.build(input);
        const result2 = bundleBuilder.build(input);

        expect(result1.checksum).toBe(result2.checksum);
      } finally {
        vi.useRealTimers();
      }
    });

    it("generates fileName with correct naming convention", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.fileName).toMatch(/^CONTAINER_111222333_102111222_202604_\w+\.xml$/);
    });

    it("escapes XML special characters in IK numbers and names", () => {
      const doc = makeElnwDoc({ leistungserbringerIk: "1<2&3\"4'5" });
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "1<2&3\"4'5",
        senderName: "Test & Dienst",
        receiverIK: "102111222",
        receiverName: "DAK > NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain("<Absender>1&lt;2&amp;3&quot;4&apos;5</Absender>");
      expect(result.xml).not.toContain("<Absender>1<2&3");
    });
  });

  describe("buildAndPersist() — type-safe DB persistence", () => {
    it("persists a bundle with all required fields using NewElnwBundle type", async () => {
      const doc = makeElnwDoc();
      const bundle = await bundleBuilder.buildAndPersist(
        {
          tenantId: TENANT_ID,
          senderIK: "111222333",
          senderName: "Pflegedienst Test",
          receiverIK: "102111222",
          receiverName: "DAK NRW",
          billingPeriod: { year: 2026, month: 4 },
          edifactData: makeMinimalEdifactInput(),
          elnwDocuments: [doc],
        },
        PERIOD_ID
      );

      expect(bundle.id).toBeDefined();
      expect(bundle.tenantId).toBe(TENANT_ID);
      expect(bundle.billingPeriodId).toBe(PERIOD_ID);
      expect(bundle.leistungserbringerIk).toBe("111222333");
      expect(bundle.kostentraegerIk).toBe("102111222");
      expect(typeof bundle.fileName).toBe("string");
      expect(bundle.fileName).toContain("CONTAINER_");
      expect(bundle.containerXml).toContain("<Container");
      expect(bundle.edifactContent).toContain("UNB+");
      expect(bundle.elnwDocumentCount).toBe(1);
      expect(bundle.checksumSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(bundle.fileSizeBytes).toBeGreaterThan(0);
      expect(bundle.submissionCount).toBe(0);
    });

    it("stores actual EDIFACT DTA content in edifactContent (not claim IDs)", async () => {
      const doc = makeElnwDoc();
      const bundle = await bundleBuilder.buildAndPersist(
        {
          tenantId: TENANT_ID,
          senderIK: "111222333",
          senderName: "Pflegedienst Test",
          receiverIK: "102111222",
          receiverName: "DAK NRW",
          billingPeriod: { year: 2026, month: 4 },
          edifactData: makeMinimalEdifactInput(),
          elnwDocuments: [doc],
        },
        PERIOD_ID
      );

      expect(bundle.edifactContent).toContain("UNB+UNOC:3+111222333+102111222");
      expect(bundle.edifactContent).toContain("SLF+LK21+2+2500+5000+20260410");
      expect(bundle.edifactContent).toContain("UNT+");
      expect(bundle.edifactContent).toContain("UNZ+");
    });

    it("computes correct fileSizeBytes", async () => {
      const doc = makeElnwDoc();
      const bundle = await bundleBuilder.buildAndPersist(
        {
          tenantId: TENANT_ID,
          senderIK: "111222333",
          senderName: "Pflegedienst Test",
          receiverIK: "102111222",
          receiverName: "DAK NRW",
          billingPeriod: { year: 2026, month: 4 },
          edifactData: makeMinimalEdifactInput(),
          elnwDocuments: [doc],
        },
        PERIOD_ID
      );

      const actualSize = Buffer.byteLength(bundle.containerXml, "utf-8");
      expect(bundle.fileSizeBytes).toBe(actualSize);
    });

    it("persists multiple eLNW documents with correct count", async () => {
      const doc1 = makeElnwDoc();
      const doc2 = makeElnwDoc({
        leistungszeitraumVon: "2026-05-01",
        leistungszeitraumBis: "2026-05-31",
      });
      const bundle = await bundleBuilder.buildAndPersist(
        {
          tenantId: TENANT_ID,
          senderIK: "111222333",
          senderName: "Pflegedienst Test",
          receiverIK: "102111222",
          receiverName: "DAK NRW",
          billingPeriod: { year: 2026, month: 4 },
          edifactData: makeMinimalEdifactInput(),
          elnwDocuments: [doc1, doc2],
        },
        PERIOD_ID
      );

      expect(bundle.elnwDocumentCount).toBe(2);
      expect(bundle.containerXml).toContain('<eLNW-Dokumente anzahl="2">');
    });
  });

  describe("buildBundle() — end-to-end flow", () => {
    it("persists bundle and resolves billingPeriodId from submission lookup", async () => {
      const doc = makeElnwDoc();
      const bundle = await bundleBuilder.buildBundle(
        TENANT_ID,
        [CLAIM_ID],
        makeMinimalEdifactInput(),
        [doc],
        "111222333",
        "102111222"
      );

      expect(bundle.id).toBeDefined();
      expect(bundle.tenantId).toBe(TENANT_ID);
      expect(bundle.containerXml).toContain("<Container");
      expect(bundle.edifactContent).toContain("UNB+");
      expect(bundle.checksumSha256).toMatch(/^[0-9a-f]{64}$/);
    });

    it("throws when no eLNW documents provided", async () => {
      await expect(
        bundleBuilder.buildBundle(
          TENANT_ID,
          [CLAIM_ID],
          makeMinimalEdifactInput(),
          [],
          "111222333",
          "102111222"
        )
      ).rejects.toThrow("No eLNW documents provided");
    });

    it("falls back to billingPeriods table when no submission record exists", async () => {
      const doc = makeElnwDoc();
      const bundle = await bundleBuilder.buildBundle(
        TENANT_ID,
        ["nonexistent-claim-id"],
        makeMinimalEdifactInput(),
        [doc],
        "111222333",
        "102111222"
      );

      expect(bundle.billingPeriodId).toBe(PERIOD_ID);
    });
  });

  describe("Container-XML structure validation (TA1_6.4.0)", () => {
    it("contains all three mandatory sections: Kopf, EDIFACT, eLNW-Dokumente", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain("<Kopf>");
      expect(result.xml).toContain("</Kopf>");
      expect(result.xml).toContain("<EDIFACT>");
      expect(result.xml).toContain("</EDIFACT>");
      expect(result.xml).toContain("<eLNW-Dokumente");
      expect(result.xml).toContain("</eLNW-Dokumente>");
    });

    it("maintains correct XML nesting order", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      const kopfIdx = result.xml.indexOf("<Kopf>");
      const edifactIdx = result.xml.indexOf("<EDIFACT>");
      const docsIdx = result.xml.indexOf("<eLNW-Dokumente");
      expect(kopfIdx).toBeLessThan(edifactIdx);
      expect(edifactIdx).toBeLessThan(docsIdx);
    });

    it("includes schemaLocation for Container 6.4 schema", () => {
      const doc = makeElnwDoc();
      const input: ContainerInput = {
        tenantId: TENANT_ID,
        senderIK: "111222333",
        senderName: "Pflegedienst Test",
        receiverIK: "102111222",
        receiverName: "DAK NRW",
        billingPeriod: { year: 2026, month: 4 },
        edifactData: makeMinimalEdifactInput(),
        elnwDocuments: [doc],
      };

      const result = bundleBuilder.build(input);

      expect(result.xml).toContain(
        'xsi:schemaLocation="http://www.gkv-datenaustausch.de/schemas/container/6.4 Container_6.4.xsd"'
      );
    });
  });
});
