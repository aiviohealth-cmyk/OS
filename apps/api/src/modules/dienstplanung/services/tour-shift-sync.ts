import { db } from "@aivio/db";
import { shifts, tours, eq, and, isNull } from "@aivio/db";

export class TourShiftSyncService {
  constructor(private tenantId: string) {}

  /**
   * Called when a tour is assigned to a staff member.
   * Finds or creates a shift for that date with tourId set.
   */
  async syncOnTourAssignment(
    tourId: string,
    staffId: string,
    date: string,
  ): Promise<void> {
    // Find existing shift for this staff on this date
    const [existing] = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.tenantId, this.tenantId),
          eq(shifts.staffId, staffId),
          eq(shifts.shiftDate, date),
          isNull(shifts.deletedAt),
        ),
      )
      .limit(1);

    if (existing) {
      // Link tourId to existing shift
      await db
        .update(shifts)
        .set({ tourId, updatedAt: new Date() } as any)
        .where(
          and(eq(shifts.id, existing.id), eq(shifts.tenantId, this.tenantId)),
        );
    } else {
      // Get tour details to derive shift times from tour
      const [tour] = await db
        .select()
        .from(tours)
        .where(
          and(
            eq(tours.id, tourId),
            eq(tours.tenantId, this.tenantId),
            isNull(tours.deletedAt),
          ),
        )
        .limit(1);

      if (!tour) return;

      await db.insert(shifts).values({
        tenantId: this.tenantId,
        staffId,
        tourId,
        shiftDate: date,
        shiftType: "custom",
        startTime: "07:00",
        endTime: "15:00",
        status: "draft",
      } as any);
    }
  }

  /**
   * Called when a shift is deleted. Clears tourId reference from any tour pointing at it.
   * Since tourId lives on shifts (not on tours), we just need to verify the shift is gone.
   */
  async syncOnShiftDelete(shiftId: string): Promise<void> {
    // The tourId FK on shifts is SET NULL on delete, so no further action needed
    // when the shift row itself is hard-deleted. For soft-deletes we clear tourId.
    await db
      .update(shifts)
      .set({ tourId: null, updatedAt: new Date() } as any)
      .where(and(eq(shifts.id, shiftId), eq(shifts.tenantId, this.tenantId)));
  }
}
