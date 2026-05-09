import { db } from "@aivio/db";
import {
  billingClaims,
  billingPositions,
  billingPeriods,
  leistungskomplexe,
  patients,
  tenants,
  kostentraeger,
} from "@aivio/db";
import { eq, and } from "@aivio/db";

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

/**
 * eLNW XML generator per §105 SGB XI Technische Anlage Version 6.x.
 *
 * Produces XML for submission to a Pflegekasse via nCara Solutions Cloud.
 * Schema: http://www.gkv-datenaustausch.de/schemas/elnw/6.0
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
      .where(
        and(
          eq(billingClaims.id, claimId),
          eq(billingClaims.tenantId, tenantId),
        ),
      )
      .then((r) => r[0]);

    if (!claim) throw new Error(`Claim ${claimId} not found`);

    const positions = await db
      .select({
        lkNumber: leistungskomplexe.lkNumber,
        quantity: billingPositions.quantity,
        unitCents: billingPositions.unitCents,
        totalCents: billingPositions.totalCents,
      })
      .from(billingPositions)
      .leftJoin(
        leistungskomplexe,
        eq(billingPositions.lkId, leistungskomplexe.id),
      )
      .where(eq(billingPositions.claimId, claimId));

    if (positions.length === 0)
      throw new Error(`No positions for claim ${claimId}`);

    const patient = await db
      .select()
      .from(patients)
      .where(
        and(eq(patients.id, claim.patientId), eq(patients.tenantId, tenantId)),
      )
      .then((r) => r[0]);

    if (!patient) throw new Error("Patient not found");

    const tenant = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, tenantId))
      .then((r) => r[0]);

    if (!tenant) throw new Error("Tenant not found");
    if (!tenant.ikNummer) throw new Error("Tenant IK-Nummer not configured");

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
    const dateiname = `ELNW_${tenant.ikNummer}_${period.year}${String(period.month).padStart(2, "0")}_${claim.id.slice(0, 8)}.xml`;

    const positionsXml = positions
      .map(
        (p) => `      <Leistung>
        <LKNummer>${escapeXml(p.lkNumber ?? "UNKNOWN")}</LKNummer>
        <Anzahl>${p.quantity}</Anzahl>
        <Einzelbetrag>${centsToEuro(p.unitCents)}</Einzelbetrag>
        <Gesamtbetrag>${centsToEuro(p.totalCents)}</Gesamtbetrag>
      </Leistung>`,
      )
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<ELNW xmlns="http://www.gkv-datenaustausch.de/schemas/elnw/6.0"
      xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
      xsi:schemaLocation="http://www.gkv-datenaustausch.de/schemas/elnw/6.0 ELNW_6.0.xsd">
  <Nutzdaten>
    <Kopf>
      <Erstellungsdatum>${creationDate}</Erstellungsdatum>
      <Version>6.0</Version>
      <Dateiname>${escapeXml(dateiname)}</Dateiname>
    </Kopf>
    <Leistungserbringer>
      <IK>${escapeXml(tenant.ikNummer)}</IK>
      <Name>${escapeXml(tenant.name)}</Name>
    </Leistungserbringer>
    <Empfaenger>
      <IK>${escapeXml(claim.kostentraegerIk)}</IK>
    </Empfaenger>
    <Leistungsnachweis>
      <Versicherter>
        <Versichertennummer>${escapeXml(patient.versichertenNummer ?? "")}</Versichertennummer>
        <Nachname>${escapeXml(patient.lastName)}</Nachname>
        <Vorname>${escapeXml(patient.firstName)}</Vorname>
        <Geburtsdatum>${escapeXml(String(patient.dateOfBirth))}</Geburtsdatum>
      </Versicherter>
      <Leistungszeitraum>
        <Von>${leistungszeitraumVon}</Von>
        <Bis>${leistungszeitraumBis}</Bis>
      </Leistungszeitraum>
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
