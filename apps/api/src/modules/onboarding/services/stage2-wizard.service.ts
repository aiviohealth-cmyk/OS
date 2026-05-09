import {
  db,
  companyOnboardingWizard,
  tenants,
  eq,
  and,
  isNotNull,
} from "@aivio/db";

// ─── Validation helpers ───────────────────────────────────────────────────────

/**
 * Validates an Institutionskennzeichen (IK) using the BAS (Bundesagentur für
 * Arbeit Sozial) check-digit algorithm as specified by GKV-Spitzenverband.
 *
 * Structure: d1 d2 | d3 d4 d5 d6 d7 d8 | d9
 *   d1-d2: Bereichsnummer (area code)
 *   d3-d8: Seriennummer (sequential number)
 *   d9: Prüfziffer (check digit)
 *
 * Check digit computation:
 *   1. Take the 6-digit Seriennummer (positions 3–8, 1-indexed).
 *   2. Multiply left-to-right by alternating weights [2,1,2,1,2,1].
 *   3. For products ≥ 10, sum its two decimal digits (cross-sum).
 *   4. Sum all six results.
 *   5. Check digit = (10 − (sum mod 10)) mod 10.
 */
export function validateIkNummer(ik: string): boolean {
  const digits = ik.replace(/\s/g, "");
  if (!/^\d{9}$/.test(digits)) return false;

  const serial = digits.slice(2, 8); // positions 3–8 (0-indexed: 2–7)
  const weights = [2, 1, 2, 1, 2, 1];
  let sum = 0;
  for (let i = 0; i < 6; i++) {
    const product = Number(serial[i]) * weights[i]!;
    sum += product >= 10 ? Math.floor(product / 10) + (product % 10) : product;
  }
  const expected = (10 - (sum % 10)) % 10;
  return Number(digits[8]) === expected;
}

/**
 * Validates the format of a HKP-Nummer (Heilmittelkennzeichen-Praxis).
 * Format: optional 2-letter prefix (Bundesland) + 9-digit IK-format number,
 * or plain 9 digits. Per issue spec, format-check only (not full IK check-digit).
 */
export function validateHkpNumber(hkp: string): boolean {
  const cleaned = hkp.replace(/\s/g, "").toUpperCase();
  return /^\d{9}$/.test(cleaned) || /^[A-Z]{2}\d{9}$/.test(cleaned);
}

/**
 * Validates an IBAN using the ISO 13616 mod-97 algorithm.
 * Supports German IBANs (DE, 22 chars) and the full IBAN alphabet.
 */
export function validateIban(iban: string): boolean {
  const cleaned = iban.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]+$/.test(cleaned)) return false;

  // Rearrange: move first 4 chars to end
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);

  // Convert letters to digits (A=10 … Z=35)
  const numeric = rearranged
    .split("")
    .map((ch) => (/[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch))
    .join("");

  // Compute mod 97 in chunks to handle large numbers in JS
  let remainder = 0;
  for (const ch of numeric) {
    remainder = (remainder * 10 + Number(ch)) % 97;
  }
  return remainder === 1;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface BankDetails {
  iban: string;
  bic?: string;
  accountHolder: string;
  bankName?: string;
}

export interface StaffMember {
  firstName: string;
  lastName: string;
  role: string;
  email?: string;
  phone?: string;
}

export interface QmSettings {
  system?: string;
  certificationStatus?: "none" | "in_progress" | "certified";
  lastAuditDate?: string; // ISO date string
  nextAuditDate?: string;
}

export interface Stage2WizardInput {
  hkpNumber?: string;
  institutionskennzeichen?: string;
  bankDetails?: BankDetails;
  staff?: StaffMember[];
  qmSettings?: QmSettings;
}

export interface Stage2ValidationError {
  field: string;
  code: string;
  message: string;
}

// ─── Service functions ────────────────────────────────────────────────────────

function computeCompletedSteps(row: {
  hkpNumber: string | null;
  institutionskennzeichen: string | null;
  bankDetails: unknown;
  staff: unknown;
  qmSettings: unknown;
}): string[] {
  const steps: string[] = [];
  if (row.hkpNumber) steps.push("hkp");
  if (row.institutionskennzeichen) steps.push("ik");
  if (row.bankDetails) steps.push("bank");
  if (Array.isArray(row.staff) && (row.staff as unknown[]).length > 0)
    steps.push("staff");
  if (row.qmSettings) steps.push("qm");
  return steps;
}

function validateInput(input: Stage2WizardInput): Stage2ValidationError[] {
  const errors: Stage2ValidationError[] = [];

  if (input.institutionskennzeichen !== undefined) {
    if (!validateIkNummer(input.institutionskennzeichen)) {
      errors.push({
        field: "institutionskennzeichen",
        code: "IK_INVALID_CHECK_DIGIT",
        message:
          "IK-Nummer muss 9-stellig sein und eine gültige Prüfziffer gemäß BAS-Algorithmus haben.",
      });
    }
  }

  if (input.hkpNumber !== undefined) {
    if (!validateHkpNumber(input.hkpNumber)) {
      errors.push({
        field: "hkpNumber",
        code: "HKP_INVALID_FORMAT",
        message:
          "HKP-Nummer muss 9 Ziffern haben (ggf. mit 2-stelligem Bundesland-Präfix).",
      });
    }
  }

  if (input.bankDetails !== undefined) {
    if (!validateIban(input.bankDetails.iban)) {
      errors.push({
        field: "bankDetails.iban",
        code: "IBAN_INVALID",
        message: "IBAN ist ungültig.",
      });
    }
    if (!input.bankDetails.accountHolder?.trim()) {
      errors.push({
        field: "bankDetails.accountHolder",
        code: "ACCOUNT_HOLDER_REQUIRED",
        message: "Kontoinhaber ist erforderlich.",
      });
    }
  }

  return errors;
}

export async function saveWizardProgress(
  tenantId: string,
  input: Stage2WizardInput,
): Promise<{
  wizard: typeof companyOnboardingWizard.$inferSelect;
  errors: Stage2ValidationError[];
}> {
  const errors = validateInput(input);
  if (errors.length > 0) {
    throw Object.assign(new Error("Validation failed"), {
      code: "VALIDATION_ERROR",
      errors,
    });
  }

  // Upsert — create row if none exists, patch provided fields otherwise
  const existing = await db
    .select()
    .from(companyOnboardingWizard)
    .where(eq(companyOnboardingWizard.tenantId, tenantId))
    .limit(1);

  const now = new Date();

  if (existing.length === 0) {
    const [row] = await db
      .insert(companyOnboardingWizard)
      .values({
        tenantId,
        hkpNumber: input.hkpNumber ?? null,
        institutionskennzeichen: input.institutionskennzeichen ?? null,
        bankDetails: input.bankDetails ?? null,
        staff: input.staff ?? null,
        qmSettings: input.qmSettings ?? null,
        completedSteps: [],
        updatedAt: now,
      } as any)
      .returning();

    if (!row) throw new Error("Insert returned no row");
    const completedSteps = computeCompletedSteps(row);
    const [updated] = await db
      .update(companyOnboardingWizard)
      .set({ completedSteps, updatedAt: now } as any)
      .where(eq(companyOnboardingWizard.id, row.id))
      .returning();
    return { wizard: updated!, errors: [] };
  }

  const current = existing[0]!;

  const patch: any = { updatedAt: now };
  if (input.hkpNumber !== undefined) patch.hkpNumber = input.hkpNumber;
  if (input.institutionskennzeichen !== undefined)
    patch.institutionskennzeichen = input.institutionskennzeichen;
  if (input.bankDetails !== undefined) patch.bankDetails = input.bankDetails;
  if (input.staff !== undefined) patch.staff = input.staff;
  if (input.qmSettings !== undefined) patch.qmSettings = input.qmSettings;

  const merged = { ...current, ...patch };
  const completedSteps = computeCompletedSteps(merged as typeof current);
  patch.completedSteps = completedSteps;

  const [updated] = await db
    .update(companyOnboardingWizard)
    .set(patch)
    .where(eq(companyOnboardingWizard.id, current.id))
    .returning();

  return { wizard: updated!, errors: [] };
}

const REQUIRED_STEPS = ["hkp", "ik", "bank"] as const;

export async function completeOnboarding(
  tenantId: string,
): Promise<{ completedAt: Date }> {
  const [wizard] = await db
    .select()
    .from(companyOnboardingWizard)
    .where(eq(companyOnboardingWizard.tenantId, tenantId))
    .limit(1);

  if (!wizard) {
    throw Object.assign(
      new Error("Wizard-Daten nicht gefunden. Bitte zuerst Stage 2 ausfüllen."),
      {
        code: "WIZARD_NOT_STARTED",
      },
    );
  }

  const missing = REQUIRED_STEPS.filter(
    (s) => !(wizard.completedSteps as string[]).includes(s),
  );

  if (missing.length > 0) {
    throw Object.assign(
      new Error(`Pflichtfelder fehlen: ${missing.join(", ")}`),
      {
        code: "WIZARD_INCOMPLETE",
        missingSteps: missing,
      },
    );
  }

  const completedAt = new Date();

  await db
    .update(tenants)
    .set({ onboardingCompletedAt: completedAt, updatedAt: completedAt } as any)
    .where(eq(tenants.id, tenantId));

  return { completedAt };
}

export async function getWizardStatus(tenantId: string): Promise<{
  isComplete: boolean;
  completedAt: Date | null;
  completedSteps: string[];
  wizard: typeof companyOnboardingWizard.$inferSelect | null;
}> {
  const [tenant] = await db
    .select({ onboardingCompletedAt: tenants.onboardingCompletedAt })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);

  const [wizard] = await db
    .select()
    .from(companyOnboardingWizard)
    .where(eq(companyOnboardingWizard.tenantId, tenantId))
    .limit(1);

  return {
    isComplete: !!tenant?.onboardingCompletedAt,
    completedAt: tenant?.onboardingCompletedAt ?? null,
    completedSteps: wizard ? (wizard.completedSteps as string[]) : [],
    wizard: wizard ?? null,
  };
}

export async function resetWizard(
  tenantId: string,
  confirmReset: boolean,
): Promise<void> {
  if (!confirmReset) {
    throw Object.assign(
      new Error("confirmReset muss true sein, um den Wizard zurückzusetzen."),
      {
        code: "RESET_NOT_CONFIRMED",
      },
    );
  }

  // Clear onboardingCompletedAt on tenant
  await db
    .update(tenants)
    .set({ onboardingCompletedAt: null, updatedAt: new Date() } as any)
    .where(eq(tenants.id, tenantId));

  // Delete wizard row (fresh start on next PUT)
  await db
    .delete(companyOnboardingWizard)
    .where(eq(companyOnboardingWizard.tenantId, tenantId));
}
