import type { MultiYearKpi, AnnualTarget } from "../schemas/index.js";

export class KpiService {
  // Mock data - replace with actual database queries
  private annualTargets: AnnualTarget[] = [
    {
      year: 2024,
      targetKpi: "patient_satisfaction",
      targetValue: 90,
      currentValue: 85,
      progress: 94.4,
    },
    {
      year: 2024,
      targetKpi: "treatment_success_rate",
      targetValue: 80,
      currentValue: 78,
      progress: 97.5,
    },
  ];

  async getAnnualTarget(year: number, kpi: string): Promise<AnnualTarget | null> {
    return this.annualTargets.find((t) => t.year === year && t.targetKpi === kpi) || null;
  }

  async updateAnnualTarget(
    year: number,
    kpi: string,
    update: { currentValue: number }
  ): Promise<AnnualTarget | null> {
    const target = await this.getAnnualTarget(year, kpi);
    if (!target) return null;

    target.currentValue = update.currentValue;
    target.progress = Number(((target.currentValue / target.targetValue) * 100).toFixed(1));

    return target;
  }

  async getMultiYearKpi(kpi: string, startYear: number, endYear: number): Promise<MultiYearKpi> {
    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      const target = this.annualTargets.find((t) => t.year === year && t.targetKpi === kpi);
      years.push({
        year,
        value: target?.currentValue || 0,
      });
    }

    return {
      kpi,
      years,
    };
  }
}
