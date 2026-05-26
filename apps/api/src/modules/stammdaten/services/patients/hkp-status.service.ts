import { type TenantId, and, eq } from "@aivio/db";
import { db, hkpVerordnungen } from "@aivio/db";
import { HkpVerordnungService } from "../hkp-verordnungen.js";

export class HkpStatusService {
  private hkpVerordnungService: HkpVerordnungService;

  constructor(tenantId: TenantId) {
    this.hkpVerordnungService = new HkpVerordnungService(tenantId);
  }

  async getHkpStatus(patientId: string) {
    const verordnungen = await this.hkpVerordnungService.findByPatientId(patientId);
    const activeVerordnung = verordnungen
      .filter((v) => new Date(v.laufzeitBis) >= new Date())
      .sort((a, b) => new Date(b.laufzeitBis).getTime() - new Date(a.laufzeitBis).getTime())
      .at(0);

    if (!activeVerordnung) {
      return {
        hasHkp: false,
        status: "rot" as const,
        laufzeitBis: null,
        daysUntilExpiry: null,
      };
    }

    const today = new Date();
    const expiry = new Date(activeVerordnung.laufzeitBis);
    const timeDiff = expiry.getTime() - today.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

    let status: "gruen" | "gelb" | "rot";
    if (daysDiff > 14) {
      status = "gruen";
    } else if (daysDiff > 0) {
      status = "gelb";
    } else {
      status = "rot";
    }

    return {
      hasHkp: true,
      status,
      laufzeitBis: activeVerordnung.laufzeitBis,
      daysUntilExpiry: daysDiff > 0 ? daysDiff : null,
    };
  }
}
