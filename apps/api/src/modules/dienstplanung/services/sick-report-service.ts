// @ts-nocheck
import { db } from "@aivio/db";
import { shifts, availability, eq, and, isNull } from "@aivio/db";
import type { Shift } from "@aivio/db";

export type SickReportResult = {
  shiftId: string;
  staffId: string;
  date: string;
  substitutionNeeded: boolean;
};

export class SickReportService {
  constructor(private tenantId: string) {}

  /**
   * Mark a shift as sick report
   * - Updates shift status to 'cancelled' with sick note
   * - Creates availability entry (sick) for the staff member on that date
   * - Returns shift info for substitution workflow
   */
  async reportSick(shiftId: string): Promise<SickReportResult> {
    // Get the shift
    const [existingShift] = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.id, shiftId),
          eq(shifts.tenantId, this.tenantId),
          isNull(shifts.deletedAt)
        )
      );

    if (!existingShift) {
      throw new Error(`Shift ${shiftId} not found`);
    }

    const shiftDate = existingShift.shiftDate;
    const staffId = existingShift.staffId;

    // Update shift status to cancelled with note
    await db
      .update(shifts)
      .set({
        status: "cancelled",
        notes: existingShift.notes
          ? `${existingShift.notes} | Krankmeldung`
          : "Krankmeldung",
        updatedAt: new Date(),
      })
      .where(and(eq(shifts.id, shiftId), eq(shifts.tenantId, this.tenantId)));

    // Create availability entry for sick
    await db.insert(availability).values({
      tenantId: this.tenantId,
      staffId: staffId,
      availabilityDate: shiftDate,
      availabilityType: "sick",
      note: "Automatisch erstellt durch Krankmeldung",
    });

    return {
      shiftId: shiftId,
      staffId: staffId,
      date: shiftDate,
      substitutionNeeded: true,
    };
  }
}
