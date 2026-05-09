// @ts-nocheck
import { db } from "@aivio/db";
import { invoices, tenants, eq, lte, isNull, and } from "@aivio/db";

export type DunningStage =
  | "overdue"
  | "mahnung_1"
  | "mahnung_2"
  | "inkasso"
  | "abgeschrieben";

interface DunningConfig {
  mahnung1AfterDays: number;
  mahnung2AfterDays: number;
  inkassoAfterDays: number;
  sendEmail: boolean;
}

const DEFAULT_CONFIG: DunningConfig = {
  mahnung1AfterDays: 14,
  mahnung2AfterDays: 28,
  inkassoAfterDays: 45,
  sendEmail: true,
};

function getNextStage(current: DunningStage): DunningStage | null {
  const progression: DunningStage[] = [
    "overdue",
    "mahnung_1",
    "mahnung_2",
    "inkasso",
  ];
  const idx = progression.indexOf(current);
  return idx >= 0 && idx < progression.length - 1 ? progression[idx + 1] : null;
}

function shouldEscalate(
  stage: DunningStage,
  daysOverdue: number,
  config: DunningConfig,
): boolean {
  if (stage === "overdue" && daysOverdue >= config.mahnung1AfterDays)
    return true;
  if (stage === "mahnung_1" && daysOverdue >= config.mahnung2AfterDays)
    return true;
  if (stage === "mahnung_2" && daysOverdue >= config.inkassoAfterDays)
    return true;
  return false;
}

export class DunningService {
  async runDailyDunningJob(
    tenantId: string,
  ): Promise<{ processed: number; escalated: number }> {
    let processed = 0;
    let escalated = 0;

    try {
      const overdueInvoices = await db
        .select()
        .from(invoices)
        .where(
          and(
            eq(invoices.tenantId, tenantId),
            lte(invoices.dueDate, new Date().toISOString().split("T")[0]),
          ),
        );

      const config = DEFAULT_CONFIG;
      const now = new Date();

      for (const invoice of overdueInvoices) {
        if (
          invoice.status === "paid" ||
          invoice.status === "written_off" ||
          invoice.status === "factored"
        ) {
          continue;
        }
        processed++;

        const dueDate = new Date(invoice.dueDate);
        const daysOverdue = Math.floor(
          (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24),
        );

        const currentStage: DunningStage =
          (invoice as any).dunningStage ?? "overdue";

        if (shouldEscalate(currentStage, daysOverdue, config)) {
          const nextStage = getNextStage(currentStage);
          if (nextStage) {
            await db
              .update(invoices)
              .set({
                status: nextStage === "inkasso" ? "overdue" : "overdue",
                updatedAt: now,
              } as any)
              .where(eq(invoices.id, invoice.id));

            if (config.sendEmail && nextStage !== "inkasso") {
              await this.sendMahnungEmail(
                tenantId,
                invoice.id,
                nextStage,
                daysOverdue,
              ).catch((err) =>
                console.error(
                  `[Dunning] Email failed for invoice ${invoice.id}:`,
                  err,
                ),
              );
            }
            escalated++;
          }
        }
      }
    } catch (err) {
      console.error(`[Dunning] Job failed for tenant ${tenantId}:`, err);
    }

    return { processed, escalated };
  }

  private async sendMahnungEmail(
    tenantId: string,
    invoiceId: string,
    stage: DunningStage,
    daysOverdue: number,
  ): Promise<void> {
    const stageLabel = stage === "mahnung_1" ? "1. Mahnung" : "2. Mahnung";
    console.log(
      `[Dunning] Sending ${stageLabel} for invoice ${invoiceId} (${daysOverdue} days overdue)`,
    );
  }

  async getDunningCases(
    tenantId: string,
  ): Promise<{ invoiceId: string; daysOverdue: number }[]> {
    const now = new Date();
    const rows = await db
      .select({ id: invoices.id, dueDate: invoices.dueDate })
      .from(invoices)
      .where(
        and(
          eq(invoices.tenantId, tenantId),
          lte(invoices.dueDate, now.toISOString().split("T")[0]),
        ),
      );

    return rows.map((r) => ({
      invoiceId: r.id,
      daysOverdue: Math.floor(
        (now.getTime() - new Date(r.dueDate).getTime()) / (1000 * 60 * 60 * 24),
      ),
    }));
  }
}

export const dunningService = new DunningService();
