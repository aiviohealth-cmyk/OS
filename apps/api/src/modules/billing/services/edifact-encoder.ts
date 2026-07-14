import { createHash } from "node:crypto";

const EDIFACT_LINE_ENDING = "'\r\n";

interface SegmentConfig {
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
}

interface PositionInput {
  lkNumber: string;
  quantity: number;
  unitCents: number;
  performedAt: Date;
}

interface EdifactResult {
  content: string;
  checksum: string;
  numPositions: number;
  totalCents: number;
}

/**
 * EDIFACT-Encoder — Generates EDIFACT-compliant DTA format per §105 SGB XI.
 *
 * Format specification: DTA TP6 / ITSG TA1_6.4.0.
 *
 * Envelope structure:
 *   UNB — interchange header
 *   UNH — message header
 *     FKT — function code
 *     SND — sender
 *     REC — receiver (x2: IK and record type 13 for SGB XI)
 *     NAM — patient name
 *     ADR — patient address street
 *     PLZ — patient postal code + city
 *     DOB — patient date of birth
 *     VNR — patient insurance number (optional)
 *     SLF — service positions (one per line)
 *     GES — total
 *     CHK — checksum
 *   UNT — message trailer
 *   UNZ — interchange trailer
 *
 * Segments are pipe-delimited, lines terminated with "'\r\n" per EDIFACT standard.
 */
export class EdifactEncoder {
  private config: SegmentConfig;
  private positions: PositionInput[] = [];
  private interchangeRef = "";

  constructor(config: SegmentConfig) {
    this.config = config;
    this.interchangeRef = `ORAI-${Date.now().toString(36).toUpperCase()}`;
  }

  addPosition(position: PositionInput): void {
    this.positions.push(position);
  }

  build(): EdifactResult {
    const segments: string[] = [];

    const dob =
      typeof this.config.patient.dateOfBirth === "string"
        ? this.config.patient.dateOfBirth
        : this.config.patient.dateOfBirth.toISOString().split("T")[0];
    const dobCompact = dob.replace(/-/g, "");
    const now = new Date();
    const creationTimestamp =
      this.config.creationDate +
      String(now.getHours()).padStart(2, "0") +
      String(now.getMinutes()).padStart(2, "0");

    segments.push(
      `UNB+UNOC:3+${this.config.senderIK}+${this.config.receiverIK}+${creationTimestamp}+${this.interchangeRef}`
    );
    segments.push("UNH+1+ELNW:1:0:IT");
    segments.push(
      `FKT+01+07+${this.config.senderIK}+${this.config.receiverIK}+${this.config.creationDate}`
    );
    segments.push(
      `SND+${this.config.senderIK}+${escapeEdifact(this.config.senderName)}+${this.config.billingPeriod}`
    );
    segments.push(`REC+${this.config.receiverIK}+${escapeEdifact(this.config.receiverName)}`);
    segments.push("REC+13");
    segments.push(
      `NAM+${escapeEdifact(this.config.patient.lastName)}+${escapeEdifact(this.config.patient.firstName)}`
    );
    segments.push(
      `ADR+${escapeEdifact(this.config.patient.street)}+${escapeEdifact(this.config.patient.houseNumber)}`
    );
    segments.push(
      `PLZ+${this.config.patient.postalCode}+${escapeEdifact(this.config.patient.city)}`
    );
    segments.push(`DOB+${dobCompact}`);

    if (this.config.patient.versichertenNummer) {
      segments.push(`VNR+${this.config.patient.versichertenNummer}`);
    }

    let totalCents = 0;
    for (const pos of this.positions) {
      const posCents = pos.quantity * pos.unitCents;
      totalCents += posCents;
      const performedDate = pos.performedAt.toISOString().split("T")[0].replace(/-/g, "");
      segments.push(
        `SLF+${pos.lkNumber}+${pos.quantity}+${pos.unitCents}+${posCents}+${performedDate}`
      );
    }

    segments.push(`GES+${totalCents}`);

    const slfCount = this.positions.length;
    const checksum = String(slfCount).padStart(6, "0");
    segments.push(`CHK+${checksum}`);

    const numSegments = segments.length;
    segments.push(`UNT+${numSegments}+1`);
    segments.push(`UNZ+1+${this.interchangeRef}`);

    const content = segments.join(EDIFACT_LINE_ENDING) + EDIFACT_LINE_ENDING;
    const contentChecksum = createHash("sha256").update(content).digest("hex");

    return {
      content,
      checksum: contentChecksum,
      numPositions: slfCount,
      totalCents,
    };
  }
}

/**
 * Generates a full EDIFACT DTA export for a batch of claims.
 *
 * Each claim becomes one UNB..UNZ interchange. All interchanges are concatenated
 * into a single export string suitable for writing as a TA1 container file.
 */
export interface EdifactExportInput {
  claims: Array<{
    claimId: string;
    config: SegmentConfig;
    positions: PositionInput[];
  }>;
}

export interface EdifactExportResult {
  content: string;
  checksum: string;
  interchangeCount: number;
  totalPositions: number;
  totalCents: number;
}

export function buildEdifactExport(input: EdifactExportInput): EdifactExportResult {
  const interchanges: EdifactResult[] = [];

  for (const claim of input.claims) {
    const encoder = new EdifactEncoder(claim.config);
    for (const pos of claim.positions) {
      encoder.addPosition(pos);
    }
    interchanges.push(encoder.build());
  }

  const content = interchanges.map((i) => i.content).join("");
  const checksum = createHash("sha256").update(content).digest("hex");
  const totalPositions = interchanges.reduce((s, i) => s + i.numPositions, 0);
  const totalCents = interchanges.reduce((s, i) => s + i.totalCents, 0);

  return {
    content,
    checksum,
    interchangeCount: interchanges.length,
    totalPositions,
    totalCents,
  };
}

function escapeEdifact(str: string): string {
  return str
    .replace(/[?]/g, "??")
    .replace(/[']/g, "?'")
    .replace(/[+]/g, "?+")
    .replace(/[:]/g, "?:");
}

export const edifactEncoder = new EdifactEncoder({
  senderIK: "",
  receiverIK: "",
  senderName: "",
  receiverName: "",
  billingPeriod: "",
  creationDate: "",
  patient: {
    lastName: "",
    firstName: "",
    dateOfBirth: "",
    street: "",
    houseNumber: "",
    postalCode: "",
    city: "",
  },
});
