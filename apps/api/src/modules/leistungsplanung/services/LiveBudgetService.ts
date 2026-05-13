import { db, unverplanteLeistungen, leistungsplanungen, eq, and } from "@aivio/db";

export type LiveBudgetResult = {
  xiSumCents: number;
  vSumCents: number;
  privatSumCents: number;
  totalSumCents: number;
};

export class LiveBudgetService {
  constructor(private readonly tenantId: string) {}

  async calculate(patientId: string, leistungsplanungId: string): Promise<LiveBudgetResult> {
    const plan = await db.query.leistungsplanungen.findFirst({
      where: and(
        eq(leistungsplanungen.id, leistungsplanungId),
        eq(leistungsplanungen.patientId, patientId),
        eq(leistungsplanungen.tenantId, this.tenantId)
      ),
    });

    if (!plan) {
      throw new Error(`Leistungsplanung ${leistungsplanungId} not found`);
    }

    const leistungen = await db
      .select()
      .from(unverplanteLeistungen)
      .where(
        and(
          eq(unverplanteLeistungen.tenantId, this.tenantId),
          eq(unverplanteLeistungen.leistungsplanungId, leistungsplanungId)
        )
      );

    let xiSumCents = 0;
    let vSumCents = 0;
    let privatSumCents = 0;

    for (const leistung of leistungen) {
      const price = leistung.basePriceCents ?? 0;
      const sgbType = leistung.sgbType;

      if (sgbType === "XI") {
        xiSumCents += price;
      } else if (sgbType === "V") {
        vSumCents += price;
      } else {
        privatSumCents += price;
      }
    }

    return {
      xiSumCents,
      vSumCents,
      privatSumCents,
      totalSumCents: xiSumCents + vSumCents + privatSumCents,
    };
  }
}
