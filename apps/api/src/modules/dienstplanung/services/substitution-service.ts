// @ts-nocheck
import { db } from "@aivio/db";
import { shifts, staff as staffTable, availability, eq, and, isNull, not } from "@aivio/db";
import type { Shift } from "@aivio/db";

export type SubstitutionCandidate = {
  staffId: string;
  staffName: string;
  hasShift: boolean;
  hasConflict: boolean;
  conflictReason: string | null;
  qualificationMatch: boolean;
};

export class SubstitutionService {
  constructor(private tenantId: string) {}

  /**
   * Get substitution candidates for a specific shift
   * Returns all active staff with conflict information
   */
  async getSubstitutionCandidates(shiftId: string): Promise<SubstitutionCandidate[]> {
    // Get the shift details
    const [targetShift] = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.id, shiftId),
          eq(shifts.tenantId, this.tenantId),
          isNull(shifts.deletedAt)
        )
      );

    if (!targetShift) {
      throw new Error(`Shift ${shiftId} not found`);
    }

    const shiftDate = targetShift.shiftDate;

    // Get all active staff for this tenant
    const allStaff = await db
      .select()
      .from(staffTable)
      .where(
        and(
          eq(staffTable.tenantId, this.tenantId),
          eq(staffTable.status, "active"),
          isNull(staffTable.deletedAt)
        )
      );

    // Get all shifts on that date
    const shiftsOnDate = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.tenantId, this.tenantId),
          eq(shifts.shiftDate, shiftDate),
          isNull(shifts.deletedAt),
          eq(shifts.staffId, not(targetShift.staffId)) // Exclude the original staff member
        )
      );

    // Get availability entries for that date
    const availOnDate = await db
      .select()
      .from(availability)
      .where(
        and(
          eq(availability.tenantId, this.tenantId),
          eq(availability.availabilityDate, shiftDate)
        )
      );

    const candidates: SubstitutionCandidate[] = [];

    for (const member of allStaff) {
      // Skip if this is the original staff member
      if (member.id === targetShift.staffId) {
        continue;
      }

      const hasShift = shiftsOnDate.some((s) => s.staffId === member.id);
      
      // Check availability conflicts
      const staffAvail = availOnDate.find((a) => a.staffId === member.id);
      let hasConflict = false;
      let conflictReason: string | null = null;

      if (staffAvail) {
        if (staffAvail.availabilityType === "vacation") {
          hasConflict = true;
          conflictReason = "Urlaub";
        } else if (staffAvail.availabilityType === "sick") {
          hasConflict = true;
          conflictReason = "Krank";
        } else if (staffAvail.availabilityType === "unavailable") {
          hasConflict = true;
          conflictReason = "Nicht verfügbar";
        } else if (staffAvail.availabilityType === "requested_off") {
          hasConflict = true;
          conflictReason = "Freiwunsch angemeldet";
        }
      }

      // If staff already has a shift on this date, mark as conflict
      if (hasShift && !hasConflict) {
        hasConflict = true;
        conflictReason = "Bereits Dienst";
      }

      // Qualification check - for MVP, assume all match (qualificationMatch: true)
      const qualificationMatch = true;

      candidates.push({
        staffId: member.id,
        staffName: `${member.lastName}, ${member.firstName}`,
        hasShift,
        hasConflict,
        conflictReason,
        qualificationMatch,
      });
    }

    // Sort: no conflict first, then by name
    candidates.sort((a, b) => {
      if (a.hasConflict !== b.hasConflict) {
        return a.hasConflict ? 1 : -1;
      }
      return a.staffName.localeCompare(b.staffName);
    });

    return candidates;
  }
}
