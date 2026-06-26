import { db, adminAuditLog as adminAuditLogTable } from "@orai/db";

/**
 * Record an audit log entry for admin actions
 */
export async function recordAuditLog(params: {
  entityType: string;
  entityId: string;
  changedByUserId?: string;
  changedByAgentId?: string;
  action: "CREATE" | "UPDATE" | "DELETE";
  oldValues?: any;
  newValues?: any;
  ipAddress?: string;
}) {
  try {
    await db.insert(adminAuditLogTable).values({
      entityType: params.entityType,
      entityId: params.entityId,
      changedByUserId: params.changedByUserId,
      changedByAgentId: params.changedByAgentId,
      action: params.action,
      oldValues: params.oldValues ? JSON.stringify(params.oldValues) : null,
      newValues: params.newValues ? JSON.stringify(params.newValues) : null,
      ipAddress: params.ipAddress,
    });
  } catch (error) {
    // Log error but don't fail the operation
    console.error("Failed to record audit log:", error);
  }
}
