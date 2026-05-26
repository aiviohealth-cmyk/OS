import { eq, and, gte, lt } from "drizzle-orm";
import {
  db,
  narcoticPrescriptions,
  narcoticAdministrations,
  hkpVerordnungen,
  type NewNarcoticPrescription,
  type NewNarcoticAdministration,
  type TenantId,
} from "@aivio/db";

export class NarcoticService {
  private tenantId: TenantId;

  constructor(tenantId: TenantId) {
    this.tenantId = tenantId;
  }

  async createPrescription(prescription: NewNarcoticPrescription & { hkpVerordnungId: string }) {
    const [created] = await db
      .insert(narcoticPrescriptions)
      .values({
        ...prescription,
        patientId: prescription.patientId,
        hkpVerordnungId: prescription.hkpVerordnungId,
      })
      .returning();
    return created;
  }

  async findPrescriptionsByPatientId(patientId: string) {
    return await db
      .select()
      .from(narcoticPrescriptions)
      .where(eq(narcoticPrescriptions.patientId, patientId))
      .orderBy(narcoticPrescriptions.gueltigAb);
  }

  async findActivePrescription(patientId: string, date: Date = new Date()) {
    const prescriptions = await this.findPrescriptionsByPatientId(patientId);
    return prescriptions.find(
      (p) => p.status === "active" && p.gueltigAb <= date && p.gueltigBis >= date
    );
  }

  async updatePrescription(id: string, update: Partial<NewNarcoticPrescription>) {
    const [updated] = await db
      .update(narcoticPrescriptions)
      .set({ ...update, updatedAt: new Date() })
      .where(eq(narcoticPrescriptions.id, id))
      .returning();
    return updated;
  }

  async cancelPrescription(id: string) {
    return this.updatePrescription(id, { status: "cancelled" });
  }

  async createAdministration(
    administration: NewNarcoticAdministration & {
      pflegekraftId: string;
      pflegekraftSignatur: string;
    }
  ) {
    const prescription = await db
      .select()
      .from(narcoticPrescriptions)
      .where(eq(narcoticPrescriptions.id, administration.prescriptionId))
      .limit(1);

    if (!prescription[0]) {
      throw new Error("Prescription not found");
    }

    if (
      prescription[0].status !== "active" ||
      prescription[0].gueltigAb > administration.zeitpunkt ||
      prescription[0].gueltigBis < administration.zeitpunkt
    ) {
      throw new Error("No active prescription for this administration");
    }

    const [created] = await db
      .insert(narcoticAdministrations)
      .values({
        ...administration,
        patientId: administration.patientId,
        prescriptionId: administration.prescriptionId,
        praeparatName: prescription[0].praeparatName,
        wirkstoff: prescription[0].wirkstoff,
      })
      .returning();
    return created;
  }

  async findAdministrationsByPatientId(patientId: string) {
    return await db
      .select()
      .from(narcoticAdministrations)
      .where(eq(narcoticAdministrations.patientId, patientId))
      .orderBy(narcoticAdministrations.zeitpunkt);
  }

  async findAdministrationsByDateRange(patientId: string, fromDate: Date, toDate: Date) {
    return await db
      .select()
      .from(narcoticAdministrations)
      .where(
        and(
          eq(narcoticAdministrations.patientId, patientId),
          gte(narcoticAdministrations.zeitpunkt, fromDate),
          lt(narcoticAdministrations.zeitpunkt, toDate)
        )
      )
      .orderBy(narcoticAdministrations.zeitpunkt);
  }

  async findTodayAdministrations(patientId: string) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    return this.findAdministrationsByDateRange(patientId, startOfDay, endOfDay);
  }

  async updateAdministration(id: string, update: Partial<NewNarcoticAdministration>) {
    const [updated] = await db
      .update(narcoticAdministrations)
      .set({ ...update, updatedAt: new Date() })
      .where(eq(narcoticAdministrations.id, id))
      .returning();
    return updated;
  }

  async cancelAdministration(id: string) {
    return this.updateAdministration(id, { status: "cancelled" });
  }

  async getDailyReport(patientId: string, date: Date) {
    const administrations = await this.findAdministrationsByDateRange(
      patientId,
      new Date(date.getFullYear(), date.getMonth(), date.getDate()),
      new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
    );

    const prescription = await db
      .selectDistinctOn([narcoticPrescriptions.wirkstoff, narcoticPrescriptions.einheit])
      .from(narcoticPrescriptions)
      .where(
        and(
          eq(narcoticPrescriptions.patientId, patientId),
          eq(narcoticPrescriptions.status, "active")
        )
      )
      .orderBy(
        narcoticPrescriptions.wirkstoff,
        narcoticPrescriptions.einheit,
        narcoticPrescriptions.gueltigAb
      );

    return {
      patientId,
      date: date.toISOString().split("T")[0],
      administrations,
      activePrescriptions: prescription,
    };
  }
}
