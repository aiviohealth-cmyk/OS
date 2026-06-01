import { db } from "@aivio/db";
import { patients, staff } from "@aivio/db";
import { eq, and, isNull } from "drizzle-orm";

export interface ExportValidationError {
  entityType: "patient" | "staff";
  entityId: string;
  entityName: string;
  fieldName: "gender" | "salutation";
  message: string;
}

export interface ExportValidationResult {
  isValid: boolean;
  errors: ExportValidationError[];
}

/**
 * GKV Export Validator
 *
 * Validates that all required fields for GKV export are present and valid.
 * Implements hard block when patient.gender IS NULL.
 */
export interface PatientValidationInput {
  id: string;
  firstName: string;
  lastName: string;
  gender: string | null | undefined;
}

export interface SimpleValidationResult {
  hasErrors: boolean;
  errors: string[];
}

export class GkvExportValidator {
  /**
   * Static synchronous validation for pre-loaded patient data.
   * Used for unit tests and caller-side pre-checks.
   */
  static validatePatients(patients: PatientValidationInput[]): SimpleValidationResult {
    const errors: string[] = [];
    for (const patient of patients) {
      if (!patient.gender) {
        const fullName = `${patient.firstName} ${patient.lastName}`;
        errors.push(`Geschlecht für ${fullName} fehlt (Patient-ID: ${patient.id})`);
      }
    }
    return { hasErrors: errors.length > 0, errors };
  }

  /**
   * Validates patients before GKV export
   * Hard block when patient.gender IS NULL
   */
  async validatePatients(tenantId: string, patientIds: string[]): Promise<ExportValidationResult> {
    const errors: ExportValidationError[] = [];

    const patientsData = await db
      .select({
        id: patients.id,
        firstName: patients.firstName,
        lastName: patients.lastName,
        gender: patients.gender,
        salutation: patients.salutation,
      })
      .from(patients)
      .where(
        and(
          eq(patients.tenantId, tenantId),
          // Filter by IDs if provided
          patientIds.length > 0
            ? undefined // Will filter in-memory
            : undefined
        )
      );

    for (const patient of patientsData) {
      if (patientIds.length > 0 && !patientIds.includes(patient.id)) {
        continue;
      }

      const fullName = `${patient.firstName} ${patient.lastName}`;

      // Hard block: gender is required for GKV export
      if (patient.gender === null || patient.gender === undefined || patient.gender === "") {
        errors.push({
          entityType: "patient",
          entityId: patient.id,
          entityName: fullName,
          fieldName: "gender",
          message: `Geschlecht für ${fullName} fehlt (Pflichtfeld GKV §284 SGB V)`,
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates staff before export
   */
  async validateStaff(tenantId: string, staffIds?: string[]): Promise<ExportValidationResult> {
    const errors: ExportValidationError[] = [];

    const staffData = await db
      .select({
        id: staff.id,
        firstName: staff.firstName,
        lastName: staff.lastName,
        gender: staff.gender,
        salutation: staff.salutation,
      })
      .from(staff)
      .where(eq(staff.tenantId, tenantId));

    for (const member of staffData) {
      if (staffIds && staffIds.length > 0 && !staffIds.includes(member.id)) {
        continue;
      }

      const fullName = `${member.firstName} ${member.lastName}`;

      // Check gender
      if (member.gender === null || member.gender === undefined || member.gender === "") {
        errors.push({
          entityType: "staff",
          entityId: member.id,
          entityName: fullName,
          fieldName: "gender",
          message: `Geschlecht für ${fullName} fehlt (Pflichtfeld GKV §284 SGB V)`,
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Pre-export validation - throws error if validation fails
   */
  async validateForExport(tenantId: string, patientIds: string[]): Promise<void> {
    const result = await this.validatePatients(tenantId, patientIds);

    if (!result.isValid) {
      const errorMessages = result.errors.map((e) => e.message).join("; ");
      throw new Error(`GKV Export blocked: ${errorMessages}`);
    }
  }
}

export const gkvExportValidator = new GkvExportValidator();
