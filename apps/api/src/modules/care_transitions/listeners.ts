import type { FastifyInstance } from "fastify";
import cron from "node-cron";

/**
 * Register HKP expiry check cron job
 * Runs daily at 8:00 AM UTC to check for HKP expiring in ≤14 days
 */
export function registerHkpAlertCron(fastify: FastifyInstance) {
  // Schedule: Every day at 8:00 AM UTC
  cron.schedule("0 8 * * *", async () => {
    try {
      fastify.log.info("Running HKP expiry check");
      await checkHkpExpiryAndAlert(fastify);
    } catch (error) {
      fastify.log.error({ error }, "HKP expiry check failed");
    }
  });
}

async function checkHkpExpiryAndAlert(fastify: FastifyInstance) {
  const { db, patients: patientsTable, tasks: tasksTable } = await import("@aivio/db");
  const { eq, and, gt, lt, isNull, sql } = await import("drizzle-orm");

  const now = new Date();
  const fourteenDaysFromNow = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  // Find all patients with HKP expiring in ≤14 days (not expired, not already alerted)
  const expiringPatients = await db
    .select({
      id: patientsTable.id,
      tenantId: patientsTable.tenantId,
      hkpExpiryDate: patientsTable.hkpExpiryDate,
      hkpStatus: patientsTable.hkpStatus,
    })
    .from(patientsTable)
    .where(
      and(
        gt(patientsTable.hkpExpiryDate, sql`${now}`), // Not expired yet
        lt(patientsTable.hkpExpiryDate, sql`${fourteenDaysFromNow}`), // But expiring within 14 days
        isNull(patientsTable.deletedAt)
      )
    );

  fastify.log.info({ count: expiringPatients.length }, "Found patients with expiring HKP");

  // Create alert tasks for each
  for (const patient of expiringPatients) {
    const tenantId = patient.tenantId;
    const daysUntilExpiry = patient.hkpExpiryDate
      ? Math.ceil(
          (new Date(patient.hkpExpiryDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        )
      : 0;

    // Check if alert task already exists
    const existingTask = await db
      .select({ id: tasksTable.id })
      .from(tasksTable)
      .where(
        and(
          eq(tasksTable.clientId, patient.id),
          eq(tasksTable.type, "hkp_alert"),
          eq(tasksTable.status, "pending")
        )
      )
      .limit(1);

    if (existingTask.length === 0) {
      await db.insert(tasksTable).values({
        tenantId,
        type: "hkp_alert",
        priority: daysUntilExpiry <= 7 ? "urgent" : "high",
        status: "pending",
        title: `HKP Verordnung läuft in ${daysUntilExpiry} Tagen ab`,
        description: `Die HKP-Verordnung für diesen Patienten läuft am ${new Date(patient.hkpExpiryDate!).toLocaleDateString()} ab. Bitte rechtzeitig verlängern.`,
        clientId: patient.id,
        dueDate: new Date(patient.hkpExpiryDate!),
        metadata: JSON.stringify({
          hkpExpiryDate: patient.hkpExpiryDate,
          daysUntilExpiry,
          autoAlert: true,
        }),
      });

      fastify.log.info({ clientId: patient.id, daysUntilExpiry }, "Created HKP alert task");
    }
  }
}
