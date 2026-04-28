import { createHash } from "crypto";
import { db } from "@aivio/db";
import {
  dtaFiles,
  billingClaims,
  billingPositions,
  billingPeriods,
  leistungskomplexe,
  serviceRecords,
  DTAFile,
} from "@aivio/db/schema";
import { eq, and } from "drizzle-orm";

/**
 * DTA §302 Export Service
 *
 * Generates electronic billing files in EDIFACT-like format per §302 SGB V
 * for submission to German health insurance companies.
 *
 * Format: Datev-compatible text format with fixed-length records and segments.
 */
export class DTAExportService {
  async generateDTA(
    tenantId: string,
    claimId: string,
    senderIK: string
  ): Promise<{
    file: DTAFile;
    fileName: string;
    content: Buffer;
  }> {
    // Load claim with full context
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
          eq(billingClaims.tenantId, tenantId)
        )
      )
      .then((r) => r[0]);

    if (!claim) {
      throw new Error(`Claim ${claimId} not found`);
    }

    // Load positions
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
        eq(billingPositions.lkId, leistungskomplexe.id)
      )
      .leftJoin(
        serviceRecords,
        eq(billingPositions.serviceRecordId, serviceRecords.id)
      )
      .where(eq(billingPositions.claimId, claimId));

    if (positions.length === 0) {
      throw new Error(`No positions found for claim ${claimId}`);
    }

    // Load period info
    const period = await db
      .select()
      .from(billingPeriods)
      .where(eq(billingPeriods.id, claim.billingPeriodId))
      .then((r) => r[0]);

    if (!period) {
      throw new Error("Period not found");
    }

    // Generate DTA content
    const builder = new DTA302Builder({
      senderIK,
      receiverIK: claim.kostentraegerIk,
      billingPeriod: `${period.year}${String(period.month).padStart(2, "0")}`,
      creationDate: new Date().toISOString().split("T")[0].replace(/-/g, ""),
    });

    // Add positions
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

    // Save DTA file to database
    const [dtaFile] = await db
      .insert(dtaFiles)
      .values({
        tenantId,
        billingPeriodId: claim.billingPeriodId,
        kostentraegerIk: claim.kostentraegerIk,
        format: "SGB5_302",
        content,
        checksum,
        fileSizeBytes: content.length,
      })
      .returning();

    const fileName = `DTA_${claim.kostentraegerIk}_${period.year}${String(period.month).padStart(2, "0")}_${Date.now()}.txt`;

    return {
      file: dtaFile,
      fileName,
      content,
    };
  }
}

/**
 * DTA302Builder — Generates §302 SGB V compliant EDIFACT-like format
 *
 * This is a simplified implementation for ambulante Pflege (outpatient care).
 * Real-world implementation should validate against official Datev specifications.
 */
class DTA302Builder {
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
    billingPeriod: string;
    creationDate: string;
  };

  constructor(config: {
    senderIK: string;
    receiverIK: string;
    billingPeriod: string;
    creationDate: string;
  }) {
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
    // Header line
    this.lines.push(
      `FKT|01|07|${this.config.senderIK}|${this.config.receiverIK}|${this.config.creationDate}`
    );

    // Record type: 13 = ambulante Pflege (SGB XI)
    this.lines.push("REC|13");

    // Service lines (SLF)
    let totalCents = 0;
    for (const pos of this.positions) {
      const posCents = pos.quantity * pos.unitCents;
      totalCents += posCents;

      const performedDate = pos.performedAt
        .toISOString()
        .split("T")[0]
        .replace(/-/g, "");

      this.lines.push(
        `SLF|${pos.lkNumber}|${pos.quantity}|${pos.unitCents}|${posCents}|${performedDate}`
      );
    }

    // Total line
    this.lines.push(`GES|${totalCents}`);

    // Checksum of all SLF records (basic implementation)
    const checksum = this.lines
      .filter((l) => l.startsWith("SLF"))
      .length.toString()
      .padStart(6, "0");
    this.lines.push(`CHK|${checksum}`);

    // Join lines with CRLF (standard DTA line ending)
    const content = this.lines.join("\r\n") + "\r\n";

    return Buffer.from(content, "utf-8");
  }
}

export const dtaExportService = new DTAExportService();
