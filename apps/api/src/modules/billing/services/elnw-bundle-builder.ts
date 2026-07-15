import { createHash } from "node:crypto";
import { db } from "@orai/db";
import {
  type ElnwBundle,
  type NewElnwBundle,
  billingPeriods,
  elnwBundles,
  elnwSubmissions,
} from "@orai/db";
import { and, eq } from "@orai/db";
import { buildEdifactExport, type EdifactExportInput } from "./edifact-encoder.js";
import type { ElnwXmlResult } from "./elnw-generator.js";

export interface ContainerInput {
  tenantId: string;
  senderIK: string;
  senderName: string;
  receiverIK: string;
  receiverName: string;
  billingPeriod: { year: number; month: number };
  edifactData: EdifactExportInput;
  elnwDocuments: ElnwXmlResult[];
}

export interface ContainerResult {
  xml: string;
  checksum: string;
  fileName: string;
}

/**
 * Bundle-Builder — Constructs TA1_6.4.0 Container-XML packaging EDIFACT DTA content
 * and Base64-encoded eLNW documents into a single file ready for KIM dispatch (per §105 SGB XI).
 *
 * Container structure (TA1_6.4.0, Abschnitt 5.3):
 *   <Container>
 *     <Kopf/>                    — metadata header
 *     <EDIFACT>                  — embedded EDIFACT DTA content
 *     <eLNW-Dokumente anzahl="N"> — one or more Base64-encoded eLNW XML docs
 *       <Dokument fileName="..." ik="...">base64...</Dokument>
 *     </eLNW-Dokumente>
 *   </Container>
 *
 * The EDIFACT content is NOT XML-escaped because it is enclosed in a CDATA section
 * to preserve the segment structure (pipe delimiters, line endings) intact.
 */
export class ElnwBundleBuilder {
  build(input: ContainerInput): ContainerResult {
    const { senderIK, receiverIK, billingPeriod, edifactData, elnwDocuments } = input;

    const yearStr = billingPeriod.year.toString();
    const monthStr = String(billingPeriod.month).padStart(2, "0");
    const ts = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15);

    const fileName = `CONTAINER_${senderIK}_${receiverIK}_${yearStr}${monthStr}_${ts}.xml`;

    const edifactResult = buildEdifactExport(edifactData);

    const elnwDocsXml = elnwDocuments
      .map((doc) => {
        const encoded = Buffer.from(doc.xml, "utf-8").toString("base64");
        const docName =
          `ELNW_${doc.leistungserbringerIk}_${doc.kostentraegerIk}_${doc.leistungszeitraumVon}_${doc.leistungszeitraumBis}`.replace(
            /[-]/g,
            ""
          );
        return `    <Dokument fileName="${escapeXml(docName)}.xml" ik="${escapeXml(doc.leistungserbringerIk)}">${encoded}</Dokument>`;
      })
      .join("\n");

    const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<Container xmlns="http://www.gkv-datenaustausch.de/schemas/container/6.4"
           xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
           xsi:schemaLocation="http://www.gkv-datenaustausch.de/schemas/container/6.4 Container_6.4.xsd">
  <Kopf>
    <Absender>${escapeXml(senderIK)}</Absender>
    <Empfaenger>${escapeXml(receiverIK)}</Empfaenger>
    <Erstellungsdatum>${ts.slice(0, 8)}</Erstellungsdatum>
    <Version>6.4</Version>
    <Dateiname>${escapeXml(fileName)}</Dateiname>
  </Kopf>
  <EDIFACT><![CDATA[${edifactResult.content}]]></EDIFACT>
  <eLNW-Dokumente anzahl="${elnwDocuments.length}">
${elnwDocsXml}
  </eLNW-Dokumente>
</Container>`;

    const checksum = createHash("sha256").update(containerXml).digest("hex");

    return {
      xml: containerXml,
      checksum,
      fileName,
    };
  }

  /**
   * Generate and persist a bundle with full type-safe insert. Requires an explicit
   * billingPeriodId (fetched upstream via buildBundle or caller-provided).
   */
  async buildAndPersist(input: ContainerInput, billingPeriodId: string): Promise<ElnwBundle> {
    const result = this.build(input);

    const edifactResult = buildEdifactExport(input.edifactData);

    const insertValues: NewElnwBundle = {
      tenantId: input.tenantId,
      billingPeriodId,
      leistungserbringerIk: input.senderIK,
      kostentraegerIk: input.receiverIK,
      fileName: result.fileName,
      containerXml: result.xml,
      edifactContent: edifactResult.content,
      elnwDocumentCount: input.elnwDocuments.length,
      checksumSha256: result.checksum,
      fileSizeBytes: Buffer.byteLength(result.xml, "utf-8"),
    };

    const [bundle] = await db.insert(elnwBundles).values(insertValues).returning();

    return bundle!;
  }

  async buildBundle(
    tenantId: string,
    claimIds: string[],
    edifactData: EdifactExportInput,
    elnwDocuments: ElnwXmlResult[],
    senderIK: string,
    receiverIK: string
  ): Promise<ElnwBundle> {
    const firstDoc = elnwDocuments[0];
    if (!firstDoc) throw new Error("No eLNW documents provided");

    const year = Number.parseInt(firstDoc.leistungszeitraumVon.slice(0, 4), 10);
    const month = Number.parseInt(firstDoc.leistungszeitraumVon.slice(5, 7), 10);

    const periodEntry = await db
      .select({ billingPeriodId: elnwSubmissions.billingPeriodId })
      .from(elnwSubmissions)
      .where(and(eq(elnwSubmissions.tenantId, tenantId), eq(elnwSubmissions.claimId, claimIds[0])))
      .then((r) => r[0]);

    const periodId = periodEntry?.billingPeriodId;

    if (!periodId) {
      const period = await db
        .select({ id: billingPeriods.id })
        .from(billingPeriods)
        .where(
          and(
            eq(billingPeriods.tenantId, tenantId),
            eq(billingPeriods.year, year),
            eq(billingPeriods.month, month)
          )
        )
        .then((r) => r[0]);

      if (!period)
        throw new Error(`Billing period ${year}-${String(month).padStart(2, "0")} not found`);
      return this.buildAndPersist(
        {
          tenantId,
          senderIK,
          senderName: "",
          receiverIK,
          receiverName: "",
          billingPeriod: { year, month },
          edifactData,
          elnwDocuments,
        },
        period.id
      );
    }

    return this.buildAndPersist(
      {
        tenantId,
        senderIK,
        senderName: "",
        receiverIK,
        receiverName: "",
        billingPeriod: { year, month },
        edifactData,
        elnwDocuments,
      },
      periodId
    );
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const elnwBundleBuilder = new ElnwBundleBuilder();
