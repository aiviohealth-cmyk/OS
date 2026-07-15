import { db } from "@orai/db";
import {
  billingClaims,
  billingPeriods,
  billingPositions,
  kostentraeger,
  leistungskomplexe,
  patients,
  serviceRecords,
  tenants,
} from "@orai/db";
import { and, eq } from "@orai/db";

export interface ElnwGeneratorInput {
  tenantId: string;
  claimId: string;
}

export interface ElnwXmlResult {
  xml: string;
  leistungserbringerIk: string;
  kostentraegerIk: string;
  versichertenNummer: string;
  leistungszeitraumVon: string;
  leistungszeitraumBis: string;
  gesamtbetragCents: number;
}

const SGB_PARAGRAPH_MAP: Record<string, string> = {
  XI_pg2: "§36",
  XI_pg3: "§36",
  XI_pg4: "§36",
  XI_pg5: "§36",
  XI_pg1: "§38a",
  V: "§37",
} as const;

function mapSgbParagraph(sgbType: string, pflegeGrad: string): string {
  if (sgbType === "V") return "§37";
  const pg = pflegeGrad.replace("pg", "");
  const key = `XI_pg${pg}`;
  return SGB_PARAGRAPH_MAP[key] ?? "§36";
}

function formatPflegegrad(pflegeGrad: string): string {
  return pflegeGrad.replace("pg", "");
}

function formatDate(date: Date | string): string {
  if (date instanceof Date) return date.toISOString().slice(0, 10);
  return String(date).slice(0, 10);
}

/**
 * eLNW XML generator per §105 SGB XI Technische Anlage Version 6.4.0 (Stand 07.07.2025).
 *
 * Produces XML for submission to a Pflegekasse via arvato Systems TI KIM.
 * Schema: http://www.gkv-datenaustausch.de/schemas/elnw/6.4
 */
export class ElnwGenerator {
  async generateXml(tenantId: string, claimId: string): Promise<ElnwXmlResult> {
    const claim = await db
      .select({
        id: billingClaims.id,
        kostentraegerIk: billingClaims.kostentraegerIk,
        kostentraegerName: billingClaims.kostentraegerName,
        billingPeriodId: billingClaims.billingPeriodId,
        patientId: billingClaims.patientId,
        totalCents: billingClaims.totalCents,
        status: billingClaims.status,
      })
      .from(billingClaims)
      .where(and(eq(billingClaims.id, claimId), eq(billingClaims.tenantId, tenantId)))
      .then((r) => r[0]);

    if (!claim) throw new Error(`Claim ${claimId} not found`);

    const positions = await db
      .select({
        lkNumber: leistungskomplexe.lkNumber,
        sgbType: leistungskomplexe.sgbType,
        quantity: billingPositions.quantity,
        unitCents: billingPositions.unitCents,
        totalCents: billingPositions.totalCents,
        performedAt: serviceRecords.performedAt,
      })
      .from(billingPositions)
      .leftJoin(leistungskomplexe, eq(billingPositions.lkId, leistungskomplexe.id))
      .leftJoin(serviceRecords, eq(billingPositions.serviceRecordId, serviceRecords.id))
      .where(eq(billingPositions.claimId, claimId));

    if (positions.length === 0) throw new Error(`No positions for claim ${claimId}`);

    const patient = await db
      .select()
      .from(patients)
      .where(and(eq(patients.id, claim.patientId), eq(patients.tenantId, tenantId)))
      .then((r) => r[0]);

    if (!patient) throw new Error("Patient not found");

    const tenant = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .then((r) => r[0]);

    if (!tenant) throw new Error("Tenant not found");
    if (!tenant.ikNummer) throw new Error("Tenant IK-Nummer not configured");

    const pflegekasse = await db
      .select({ ikNummer: kostentraeger.ikNummer })
      .from(kostentraeger)
      .where(
        and(eq(kostentraeger.id, patient.kostentraegerId), eq(kostentraeger.tenantId, tenantId))
      )
      .then((r) => r[0]);

    const period = await db
      .select()
      .from(billingPeriods)
      .where(eq(billingPeriods.id, claim.billingPeriodId))
      .then((r) => r[0]);

    if (!period) throw new Error("Billing period not found");

    const leistungszeitraumVon = `${period.year}-${String(period.month).padStart(2, "0")}-01`;
    const lastDay = new Date(period.year, period.month, 0).getDate();
    const leistungszeitraumBis = `${period.year}-${String(period.month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const creationDate = new Date().toISOString().slice(0, 10);
    const dateiname = `ELNW_${tenant.ikNummer}_${period.year}${String(period.month).padStart(2, "0")}_LSNW.xml`;

    const positionsXml = positions
      .map((p) => {
        const paragraphRef = mapSgbParagraph(p.sgbType ?? "XI", patient.pflegeGrad);
        const leistungsdatum = p.performedAt ? formatDate(p.performedAt) : leistungszeitraumVon;
        return `      <Leistung>
        <LKNummer>${escapeXml(p.lkNumber ?? "UNKNOWN")}</LKNummer>
        <Leistungsart>${escapeXml(p.sgbType ?? "XI")}</Leistungsart>
        <SGBParagraph>${escapeXml(paragraphRef)}</SGBParagraph>
        <Leistungsdatum>${leistungsdatum}</Leistungsdatum>
        <Anzahl>${p.quantity}</Anzahl>
        <Einzelbetrag>${centsToEuro(p.unitCents)}</Einzelbetrag>
        <Gesamtbetrag>${centsToEuro(p.totalCents)}</Gesamtbetrag>
      </Leistung>`;
      })
      .join("\n");

    const pflegegradStr = formatPflegegrad(patient.pflegeGrad);

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ELNW xmlns="http://www.gkv-datenaustausch.de/schemas/elnw/6.4"
      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
      xsi:schemaLocation="http://www.gkv-datenaustausch.de/schemas/elnw/6.4 ELNW_6.4.xsd">
  <Nutzdaten>
    <Kopf>
      <Erstellungsdatum>${creationDate}</Erstellungsdatum>
      <Version>6.4</Version>
      <Dateiname>${escapeXml(dateiname)}</Dateiname>
    </Kopf>
    <Leistungserbringer>
      <IK>${escapeXml(tenant.ikNummer)}</IK>
      <Name>${escapeXml(tenant.name)}</Name>
    </Leistungserbringer>
    <Empfaenger>
      <IK>${escapeXml(claim.kostentraegerIk)}</IK>
      ${pflegekasse?.ikNummer ? `<IKPflegekasse>${escapeXml(pflegekasse.ikNummer)}</IKPflegekasse>` : ""}
    </Empfaenger>
    <Leistungsnachweis>
      <Versicherter>
        <Versichertennummer>${escapeXml(patient.versichertenNummer ?? "")}</Versichertennummer>
        <Nachname>${escapeXml(patient.lastName)}</Nachname>
        <Vorname>${escapeXml(patient.firstName)}</Vorname>
        <Geburtsdatum>${escapeXml(String(patient.dateOfBirth))}</Geburtsdatum>
        <Pflegegrad>${pflegegradStr}</Pflegegrad>
      </Versicherter>
      <Leistungszeitraum>
        <Von>${leistungszeitraumVon}</Von>
        <Bis>${leistungszeitraumBis}</Bis>
      </Leistungszeitraum>
      <Abrechnungszeitraum>
        <Monat>${String(period.month).padStart(2, "0")}</Monat>
        <Jahr>${String(period.year)}</Jahr>
      </Abrechnungszeitraum>
      <Leistungen>
${positionsXml}
      </Leistungen>
      <Gesamtbetrag>${centsToEuro(claim.totalCents)}</Gesamtbetrag>
    </Leistungsnachweis>
  </Nutzdaten>
</ELNW>`;

    return {
      xml,
      leistungserbringerIk: tenant.ikNummer,
      kostentraegerIk: claim.kostentraegerIk,
      versichertenNummer: patient.versichertenNummer ?? "",
      leistungszeitraumVon,
      leistungszeitraumBis,
      gesamtbetragCents: claim.totalCents,
    };
  }
}

const centsToEuro = (cents: number): string => (cents / 100).toFixed(2);

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const elnwGenerator = new ElnwGenerator();
