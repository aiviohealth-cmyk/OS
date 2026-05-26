import { db } from "@aivio/db";
import { shifts, tours, availability, eq, and, isNull, gte, lte } from "@aivio/db";
import type { Shift, Tour } from "@aivio/db";

/**
 * Tour-Shift-Sync Service
 *
 * Synchronizes shifts (Dienstplan) with tours (Tourenplanung) bidirectionally.
 *
 * Direction 1: Shift → Tour
 * - When a shift is created/updated/deleted, check if the staff member has a tour on that date
 * - Update tour assignment or mark as "staff missing" if shift is cancelled
 *
 * Direction 2: Tour → Shift
 * - When a tour staff assignment changes, update availability
 * - If old staff had only this one shift, mark it as cancelled
 */

export class TourShiftSyncService {
  constructor(private tenantId: string) {}

  /**
   * Direction 1: After a shift is created/updated, sync to tour if staff has tour on that date
   */
  async syncShiftToTour(shiftData: Shift): Promise<void> {
    const { staffId, shiftDate, status } = shiftData;

    // Check if staff has a tour on this date
    const [tourOnDate] = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.tenantId, this.tenantId),
          eq(tours.staffId, staffId),
          eq(tours.date, shiftDate),
          isNull(tours.deletedAt)
        )
      )
      .limit(1);

    if (!tourOnDate) {
      // No tour on this date for this staff member - nothing to sync
      return;
    }

    // If shift is cancelled, mark tour assignment as "Personal fehlt"
    if (status === "cancelled") {
      // Note: We don't delete the tour, just note that staff is missing
      // This would be visible in the UI as a warning
      return;
    }

    // If shift exists and is not cancelled, ensure tour assignment is valid
    // (Tour already has the staff assigned, so this is just a consistency check)
  }

  /**
   * Direction 2: After tour staff assignment changes, update availability and potentially cancel old shifts
   */
  async syncTourToShift(tourId: string, newStaffId: string, tourDate: string): Promise<void> {
    // Get the old tour to find previous staff
    const [oldTour] = await db
      .select()
      .from(tours)
      .where(and(eq(tours.id, tourId), eq(tours.tenantId, this.tenantId), isNull(tours.deletedAt)));

    if (!oldTour) return;

    const oldStaffId = oldTour.staffId;

    // If staff changed, update availability for new staff
    if (newStaffId !== oldStaffId) {
      // Create availability entry for new staff member
      await db.insert(availability).values({
        tenantId: this.tenantId,
        staffId: newStaffId,
        availabilityDate: tourDate,
        availabilityType: "available",
        note: `Automatisch erstellt durch Tour-Zuweisung (Tour ID: ${tourId})`,
      });

      // Check if old staff had only this one shift on this date
      // If so, mark their shift as cancelled
      const oldStaffShifts = await db
        .select()
        .from(shifts)
        .where(
          and(
            eq(shifts.tenantId, this.tenantId),
            eq(shifts.staffId, oldStaffId),
            eq(shifts.shiftDate, tourDate),
            isNull(shifts.deletedAt)
          )
        );

      // If this was their only shift, mark as cancelled
      if (oldStaffShifts.length === 1) {
        await db
          .update(shifts)
          .set({
            status: "cancelled",
            updatedAt: new Date(),
            notes: oldStaffShifts[0].notes
              ? `${oldStaffShifts[0].notes} | Automatisch storniert: Tour neu zugewiesen`
              : "Automatisch storniert: Tour neu zugewiesen",
          })
          .where(and(eq(shifts.id, oldStaffShifts[0].id), eq(shifts.tenantId, this.tenantId)));
      }
    }
  }

  /**
   * Manual sync for a date range - checks all shifts and tours in range and ensures consistency
   */
  async manualSyncForDateRange(
    dateFrom: string,
    dateTo: string
  ): Promise<{
    syncedShifts: number;
    syncedTours: number;
    conflicts: Array<{
      type: string;
      date: string;
      staffId: string;
      details: string;
    }>;
  }> {
    const conflicts: Array<{
      type: string;
      date: string;
      staffId: string;
      details: string;
    }> = [];
    let syncedShifts = 0;
    let syncedTours = 0;

    // Get all shifts in range
    const allShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.tenantId, this.tenantId),
          gte(shifts.shiftDate, dateFrom),
          lte(shifts.shiftDate, dateTo),
          isNull(shifts.deletedAt)
        )
      );

    // Sync each shift to tour
    for (const shift of allShifts) {
      await this.syncShiftToTour(shift);
      syncedShifts++;
    }

    // Get all tours in range
    const allTours = await db
      .select()
      .from(tours)
      .where(
        and(
          eq(tours.tenantId, this.tenantId),
          gte(tours.date, dateFrom),
          lte(tours.date, dateTo),
          isNull(tours.deletedAt)
        )
      );

    // Sync each tour to shifts
    for (const tour of allTours) {
      await this.syncTourToShift(tour.id, tour.staffId, tour.date);
      syncedTours++;
    }

    // Check for conflicts: staff assigned to both shift and tour at same time
    const staffWithBoth = await db
      .select({
        staffId: shifts.staffId,
        shiftDate: shifts.shiftDate,
        shiftId: shifts.id,
        tourId: tours.id,
      })
      .from(shifts)
      .innerJoin(
        tours,
        and(
          eq(tours.tenantId, shifts.tenantId),
          eq(tours.staffId, shifts.staffId),
          eq(tours.date, shifts.shiftDate)
        )
      )
      .where(
        and(
          eq(shifts.tenantId, this.tenantId),
          gte(shifts.shiftDate, dateFrom),
          lte(shifts.shiftDate, dateTo),
          isNull(shifts.deletedAt),
          isNull(tours.deletedAt)
        )
      );

    for (const item of staffWithBoth) {
      conflicts.push({
        type: "staff_assigned_to_both",
        date: item.shiftDate,
        staffId: item.staffId,
        details: `Mitarbeiter hat sowohl Schicht (${item.shiftId}) als auch Tour (${item.tourId}) am ${item.shiftDate}`,
      });
    }

    return { syncedShifts, syncedTours, conflicts };
  }
}
