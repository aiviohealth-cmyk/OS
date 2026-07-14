import { createHash } from "node:crypto";
import { db } from "@orai/db";
import { type ElnwBundle, billingClaims, elnwBundles, elnwSubmissions } from "@orai/db";
import { and, eq } from "@orai/db";
import { buildEdifactExport, type EdifactExportInput } from "./edifact-encoder.js";
import type { ElnwXmlResult } from "./elnw-generator.js";

interface ContainerInput {
  tenantId: string;
  senderIK: string;
  senderName: string;
  receiverIK: string;
  receiverName: string;
  billingPeriod: { year: number; month: number };
  edifactData: EdifactExportInput;
  elnwDocuments: ElnwXmlResult[];
}

interface ContainerResult {
  xml: string;
  checksum: string;
  bundleId: string;
  fileName: string;
}

/**
 * Bundle-Builder — Constructs TA1_6.4.0 Container-XML packaging EDIFACT data and
 * Base64-encoded eLNW documents into a single file ready for KIM dispatch (per §105 SGB XI).
 *
 * Container structure:
 *   <Container>
 *     <Kopf/>                    — metadata header
 *     <EDIFACT>                  — embedded EDIFACT DTA content
 *     <eLNW-Dokumente>           — one or more Base64-encoded eLNW XML docs
 *       <Dokument fileName="..." ik="...">base64...</Dokument>
 *     </eLNW-Dokumente>
 *   </Container>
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
  <EDIFACT>${escapeXml(edifactResult.content)}</EDIFACT>
  <eLNW-Dokumente anzahl="${elnwDocuments.length}">
${elnwDocsXml}
  </eLNW-Dokumente>
</Container>`;

    const checksum = createHash("sha256").update(containerXml).digest("hex");

    return {
      xml: containerXml,
      checksum,
      bundleId: "",
      fileName,
    };
  }

  async buildAndPersist(input: ContainerInput): Promise<ElnwBundle> {
    const result = this.build(input);

    const [bundle] = await db
      .insert(elnwBundles)
      .values({
        tenantId: input.tenantId,
        billingPeriodId: "",
        leistungserbringerIk: input.senderIK,
        kostentraegerIk: input.receiverIK,
        fileName: result.fileName,
        containerXml: result.xml,
        edifactContent: input.edifactData.claims.map((c) => c.claimId).join(","),
        elnwDocumentCount: input.elnwDocuments.length,
        checksumSha256: result.checksum,
        fileSizeBytes: Buffer.byteLength(result.xml, "utf-8"),
        submissionCount: 0,
      } as any)
      .returning();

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

    const bundle = await this.buildAndPersist({
      tenantId,
      senderIK,
      senderName: "",
      receiverIK,
      receiverName: "",
      billingPeriod: { year, month },
      edifactData,
      elnwDocuments,
    });

    if (periodEntry?.billingPeriodId) {
      await db
        .update(elnwBundles)
        .set({
          billingPeriodId: periodEntry.billingPeriodId,
        } as any)
        .where(eq(elnwBundles.id, bundle.id));
    }

    return { ...bundle, billingPeriodId: periodEntry?.billingPeriodId ?? "" } as ElnwBundle;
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
