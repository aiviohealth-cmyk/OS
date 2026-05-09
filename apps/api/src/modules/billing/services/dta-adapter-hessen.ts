// @ts-nocheck
import { createHash } from "node:crypto";
import { db } from "@aivio/db";
import {
  dta_files,
  billingClaims,
  billingPositions,
  billingPeriods,
  leistungskomplexe,
  serviceRecords,
  patients,
  tenants,
  kostentraeger,
} from "@aivio/db";
import { eq, and } from "@aivio/db";

/**
 * Hessen DTA §302 Export Adapter
 *
 * Hessen-specific extensions on top of the standard DTA §302 format:
 * - Bundesland-Kennzeichen "HE" in the header (FKT segment)
 * - Hessen LK numbers have the "HE" prefix (HE01–HE27)
 * - IK validation: Hessen Kostenträger start with "580"
 * - Additional MLD segment for HE Meldungskennung
 */
export class HessenDTAAdapter {
  async generateDTA(
    tenantId: string,
    claimId: string,
  ): Promise<{
    fileName: string;
    content: Buffer;
    checksum: string;
  }> {
    const claim = await db
      .select({
        id: billingClaims.id,
        kostentraegerIk: billingClaims.kostentraegerIk,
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

    // Hessen IK validation
    if (!claim.kostentraegerIk?.startsWith("580")) {
      throw new Error(
        `HE DTA: Kostenträger-IK ${claim.kostentraegerIk} ist kein Hessen-Kostenträger (580xxxxxxx erwartet)`,
      );
    }

    const positions = await db
      .select({
        id: billingPositions.id,
        lkId: billingPositions.lkId,
        quantity: billingPositions.quantity,
        unitCents: billingPositions.unitCents,
        totalCents: billingPositions.totalCents,
        lkNumber: leistungskomplexe.lkNumber,
        serviceRecord: {
          performedAt: serviceRecords.performedAt,
        },
      })
      .from(billingPositions)
      .leftJoin(
        leistungskomplexe,
        eq(billingPositions.lkId, leistungskomplexe.id),
      )
      .leftJoin(
        serviceRecords,
        eq(billingPositions.serviceRecordId, serviceRecords.id),
      )
      .where(eq(billingPositions.claimId, claimId));

    if (positions.length === 0) {
      throw new Error(`No positions found for claim ${claimId}`);
    }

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

    if (!tenant?.ikNummer)
      throw new Error("Tenant or IK number not configured");

    const cost = await db
      .select()
      .from(kostentraeger)
      .where(eq(kostentraeger.ikNummer, claim.kostentraegerIk))
      .then((r) => r[0]);

    const period = await db
      .select()
      .from(billingPeriods)
      .where(eq(billingPeriods.id, claim.billingPeriodId))
      .then((r) => r[0]);

    if (!period) throw new Error("Period not found");

    const builder = new HessenDTA302Builder({
      senderIK: tenant.ikNummer,
      receiverIK: claim.kostentraegerIk,
      senderName: tenant.name,
      receiverName: cost?.name || "Unknown",
      billingPeriod: `${period.year}${String(period.month).padStart(2, "0")}`,
      creationDate: new Date().toISOString().split("T")[0].replace(/-/g, ""),
      patient: {
        lastName: patient.lastName,
        firstName: patient.firstName,
        dateOfBirth: patient.dateOfBirth,
        versichertenNummer: patient.versichertenNummer,
        street: patient.street,
        houseNumber: patient.houseNumber,
        postalCode: patient.postalCode,
        city: patient.city,
      },
    });

    for (const position of positions) {
      builder.addPosition({
        lkNumber: position.lkNumber || "UNKNOWN",
        quantity: position.quantity,
        unitCents: position.unitCents,
        performedAt: position.serviceRecord?.performedAt || new Date(),
      });
    }

    const content = builder.build();
    const checksum = createHash("sha256").update(content).digest("hex");

    // Persist DTA file record
    await db.insert(dta_files).values({
      tenantId,
      billingPeriodId: claim.billingPeriodId,
      kostentraegerIk: claim.kostentraegerIk,
      format: "HE_SGB5_302",
      content,
      checksum,
      fileSizeBytes: content.length,
    });

    const fileName = `DTA_HE_${claim.kostentraegerIk}_${period.year}${String(period.month).padStart(2, "0")}_${Date.now()}.txt`;

    return { fileName, content, checksum };
  }
}

/**
 * HessenDTA302Builder — §302 SGB V format with Hessen-specific extensions
 */
class HessenDTA302Builder {
  private lines: string[] = [];
  private positions: Array<{
    lkNumber: string;
    quantity: number;
    unitCents: number;
    performedAt: Date;
  }> = [];
  private config: {
    senderIK: string;
    receiverIK: string;
    senderName: string;
    receiverName: string;
    billingPeriod: string;
    creationDate: string;
    patient: {
      lastName: string;
      firstName: string;
      dateOfBirth: Date | string;
      versichertenNummer?: string;
      street: string;
      houseNumber: string;
      postalCode: string;
      city: string;
    };
  };

  constructor(config: typeof HessenDTA302Builder.prototype.config) {
    this.config = config;
  }

  addPosition(position: {
    lkNumber: string;
    quantity: number;
    unitCents: number;
    performedAt: Date;
  }) {
    this.positions.push(position);
  }

  build(): Buffer {
    const dob =
      typeof this.config.patient.dateOfBirth === "string"
        ? this.config.patient.dateOfBirth
        : this.config.patient.dateOfBirth.toISOString().split("T")[0];

    // Header — Hessen adds bundesland code "HE" in the FKT segment (position 6)
    this.lines.push(
      `FKT|01|07|${this.config.senderIK}|${this.config.receiverIK}|${this.config.creationDate}|HE`,
    );

    this.lines.push(
      `SND|${this.config.senderIK}|${this.config.senderName}|${this.config.billingPeriod}`,
    );
    this.lines.push(
      `REC|${this.config.receiverIK}|${this.config.receiverName}`,
    );

    // Record type 13 = ambulante Pflege (SGB XI)
    this.lines.push("REC|13");

    // Hessen Meldungskennung segment (HE-specific)
    this.lines.push(`MLD|HE|${this.config.billingPeriod}|AMP`);

    this.lines.push(
      `NAM|${this.config.patient.lastName}|${this.config.patient.firstName}`,
    );
    this.lines.push(
      `ADR|${this.config.patient.street}|${this.config.patient.houseNumber}`,
    );
    this.lines.push(
      `PLZ|${this.config.patient.postalCode}|${this.config.patient.city}`,
    );
    this.lines.push(`DOB|${dob.replace(/-/g, "")}`);

    if (this.config.patient.versichertenNummer) {
      this.lines.push(`VNR|${this.config.patient.versichertenNummer}`);
    }

    let totalCents = 0;
    for (const pos of this.positions) {
      const posCents = pos.quantity * pos.unitCents;
      totalCents += posCents;

      const performedDate = pos.performedAt
        .toISOString()
        .split("T")[0]
        .replace(/-/g, "");

      this.lines.push(
        `SLF|${pos.lkNumber}|${pos.quantity}|${pos.unitCents}|${posCents}|${performedDate}`,
      );
    }

    this.lines.push(`GES|${totalCents}`);

    const checksum = this.lines
      .filter((l) => l.startsWith("SLF"))
      .length.toString()
      .padStart(6, "0");
    this.lines.push(`CHK|${checksum}`);

    return Buffer.from(`${this.lines.join("\r\n")}\r\n`, "utf-8");
  }
}

export const hessenDTAAdapter = new HessenDTAAdapter();
