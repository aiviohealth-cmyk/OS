import {
  type TenantId,
  auditEvents,
  createTenantDb,
  db,
  patientMandantTransfers,
  patients,
  tenants,
  verordnungen,
} from "@orai/db";
import { eq, and } from "@orai/db";
import { assertAccess } from "../../../lib/org-access-policy.js";

export class PatientTransferError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, code: string, statusCode = 400) {
    super(message);
    this.name = "PatientTransferError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class PatientTransferService {
  async transfer(params: {
    patientId: string;
    targetMandantId: string;
    reason?: string;
    requestingUserId: string;
    sourceTenantId: TenantId;
  }) {
    const { patientId, targetMandantId, reason, requestingUserId, sourceTenantId } = params;

    // Step 1: Validate requesting user has Holding-Admin access
    await assertAccess(requestingUserId, targetMandantId);

    // Step 2: Load patient to confirm it exists and belongs to sourceTenantId
    const sourceTenantDb = await createTenantDb(sourceTenantId);
    const [patient] = await sourceTenantDb
      .select({ id: patients.id, tenantId: patients.tenantId })
      .from(patients)
      .where(and(eq(patients.id, patientId), eq(patients.tenantId, sourceTenantId)))
      .limit(1);

    if (!patient) {
      throw new PatientTransferError(
        "Patient not found in source mandant",
        "PATIENT_NOT_FOUND",
        404
      );
    }

    // Step 3: Validate both mandants belong to the same Holding
    const [sourceTenant] = await db
      .select({ holdingId: tenants.holdingId })
      .from(tenants)
      .where(eq(tenants.id, sourceTenantId))
      .limit(1);

    const [targetTenant] = await db
      .select({ holdingId: tenants.holdingId })
      .from(tenants)
      .where(eq(tenants.id, targetMandantId))
      .limit(1);

    if (!targetTenant) {
      throw new PatientTransferError("Target mandant not found", "TARGET_MANDANT_NOT_FOUND", 404);
    }

    if (sourceTenant?.holdingId !== targetTenant?.holdingId) {
      throw new PatientTransferError(
        "Source and target mandants do not belong to the same Holding",
        "DIFFERENT_HOLDING",
        422
      );
    }

    if (sourceTenantId === targetMandantId) {
      throw new PatientTransferError(
        "Patient is already in the target mandant",
        "SAME_MANDANT",
        422
      );
    }

    // Step 4: Execute transfer in a transaction on source tenant DB
    await sourceTenantDb.transaction(async (tx) => {
      // Update patient tenant
      await tx
        .update(patients)
        .set({ tenantId: targetMandantId })
        .where(eq(patients.id, patientId));

      // Update verordnungen
      await tx
        .update(verordnungen)
        .set({ tenantId: targetMandantId })
        .where(eq(verordnungen.patientId, patientId));

      // Insert transfer audit record
      await tx.insert(patientMandantTransfers).values({
        patientId,
        fromMandantId: sourceTenantId,
        toMandantId: targetMandantId,
        reason: reason ?? null,
        transferredBy: requestingUserId,
      });

      // Insert audit_events record
      await tx.insert(auditEvents).values({
        tenantId: sourceTenantId,
        entityType: "patient",
        entityId: patientId,
        changedByUserId: requestingUserId,
        action: "UPDATE",
        oldValues: { tenantId: sourceTenantId },
        newValues: { tenantId: targetMandantId, action: "patient_mandant_transfer" },
      });
    });

    return {
      patientId,
      fromMandantId: sourceTenantId,
      toMandantId: targetMandantId,
      reason: reason ?? null,
    };
  }
}
