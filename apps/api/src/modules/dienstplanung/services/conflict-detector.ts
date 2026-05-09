export type ShiftSlot = {
  id: string;
  staffId: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  shiftType: string;
};

export type AvailabilityRecord = {
  staffId: string;
  availabilityDate: string;
  availabilityType: string;
  startTime?: string | null;
  endTime?: string | null;
};

export type ConflictType = "DOUBLE_BOOKED" | "UNAVAILABLE" | "REST_PERIOD" | "OVERTIME_WEEKLY";

export type Conflict = {
  type: ConflictType;
  shiftId: string;
  relatedShiftId?: string;
  staffId: string;
  shiftDate: string;
  message: string;
};

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function shiftDurationMinutes(shift: ShiftSlot): number {
  const start = timeToMinutes(shift.startTime);
  let end = timeToMinutes(shift.endTime);
  if (end <= start) end += 24 * 60;
  return end - start;
}

function shiftsOverlap(a: ShiftSlot, b: ShiftSlot): boolean {
  if (a.shiftDate !== b.shiftDate) return false;
  const aStart = timeToMinutes(a.startTime);
  let aEnd = timeToMinutes(a.endTime);
  if (aEnd <= aStart) aEnd += 24 * 60;
  const bStart = timeToMinutes(b.startTime);
  let bEnd = timeToMinutes(b.endTime);
  if (bEnd <= bStart) bEnd += 24 * 60;
  return aStart < bEnd && bStart < aEnd;
}

function isoWeek(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
<<<<<<< HEAD
  // ISO week algorithm: week belongs to the year of its Thursday.
  const dayOfWeek = d.getUTCDay() || 7; // 1=Mon … 7=Sun
  const thursday = new Date(d);
  thursday.setUTCDate(d.getUTCDate() + 4 - dayOfWeek);
  const year = thursday.getUTCFullYear();
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const weekNum = Math.ceil(((thursday.getTime() - jan1.getTime()) / 86400000 + 1) / 7);
  return `${year}-W${String(weekNum).padStart(2, "0")}`;
=======
  const jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7;
  jan4.setUTCDate(jan4.getUTCDate() + 1 - dayOfWeek);
  const weekNum = Math.ceil(((d.getTime() - jan4.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
>>>>>>> develop
}

export function detectConflicts(
  shifts: ShiftSlot[],
  availabilities: AvailabilityRecord[]
): Conflict[] {
  const conflicts: Conflict[] = [];

  const byStaff = new Map<string, ShiftSlot[]>();
  for (const s of shifts) {
    const list = byStaff.get(s.staffId) ?? [];
    list.push(s);
    byStaff.set(s.staffId, list);
  }

  const availByStaffDate = new Map<string, AvailabilityRecord[]>();
  for (const a of availabilities) {
    const key = `${a.staffId}|${a.availabilityDate}`;
    const list = availByStaffDate.get(key) ?? [];
    list.push(a);
    availByStaffDate.set(key, list);
  }

  for (const [staffId, staffShifts] of byStaff.entries()) {
    const sorted = [...staffShifts].sort((a, b) => {
      const dateCmp = a.shiftDate.localeCompare(b.shiftDate);
      return dateCmp !== 0 ? dateCmp : a.startTime.localeCompare(b.startTime);
    });

    // DOUBLE_BOOKED
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const a = sorted[i]!;
        const b = sorted[j]!;
        if (a.shiftDate !== b.shiftDate) break;
        if (shiftsOverlap(a, b)) {
          conflicts.push({
            type: "DOUBLE_BOOKED",
            shiftId: a.id,
            relatedShiftId: b.id,
            staffId,
            shiftDate: a.shiftDate,
            message: `Staff ${staffId} has overlapping shifts on ${a.shiftDate}: ${a.startTime}-${a.endTime} and ${b.startTime}-${b.endTime}`,
          });
        }
      }
    }

    // UNAVAILABLE
    for (const shift of staffShifts) {
      const key = `${staffId}|${shift.shiftDate}`;
      const dayAvail = availByStaffDate.get(key) ?? [];
      for (const a of dayAvail) {
<<<<<<< HEAD
        // training = staff in Fortbildung, not available for patient care
        if (["unavailable", "sick", "vacation", "training"].includes(a.availabilityType)) {
=======
        if (["unavailable", "sick", "vacation"].includes(a.availabilityType)) {
>>>>>>> develop
          conflicts.push({
            type: "UNAVAILABLE",
            shiftId: shift.id,
            staffId,
            shiftDate: shift.shiftDate,
            message: `Staff ${staffId} marked as ${a.availabilityType} on ${shift.shiftDate} but has a scheduled shift`,
          });
          break;
        }
      }
    }

    // REST_PERIOD: < 11h gap between consecutive shifts
    for (let i = 0; i < sorted.length - 1; i++) {
      const curr = sorted[i]!;
      const next = sorted[i + 1]!;

      const currDateMs = new Date(`${curr.shiftDate}T00:00:00Z`).getTime();
      const nextDateMs = new Date(`${next.shiftDate}T00:00:00Z`).getTime();

      let currEndAbs = currDateMs / 60000 + timeToMinutes(curr.endTime);
      if (timeToMinutes(curr.endTime) <= timeToMinutes(curr.startTime)) {
        currEndAbs += 24 * 60;
      }
      const nextStartAbs = nextDateMs / 60000 + timeToMinutes(next.startTime);

      const gapMinutes = nextStartAbs - currEndAbs;
      if (gapMinutes < 11 * 60) {
        conflicts.push({
          type: "REST_PERIOD",
          shiftId: next.id,
          relatedShiftId: curr.id,
          staffId,
          shiftDate: next.shiftDate,
          message: `Staff ${staffId} has only ${Math.round((gapMinutes / 60) * 10) / 10}h rest between shift ending ${curr.shiftDate} ${curr.endTime} and next starting ${next.shiftDate} ${next.startTime} (minimum 11h required)`,
        });
      }
    }

    // OVERTIME_WEEKLY: > 48h in any ISO week
    const weekHours = new Map<string, number>();
    for (const shift of staffShifts) {
      const week = isoWeek(shift.shiftDate);
      weekHours.set(week, (weekHours.get(week) ?? 0) + shiftDurationMinutes(shift));
    }
    for (const [week, totalMins] of weekHours.entries()) {
      if (totalMins > 48 * 60) {
        const overShift = staffShifts.find((s) => isoWeek(s.shiftDate) === week)!;
        conflicts.push({
          type: "OVERTIME_WEEKLY",
          shiftId: overShift.id,
          staffId,
          shiftDate: overShift.shiftDate,
          message: `Staff ${staffId} has ${Math.round((totalMins / 60) * 10) / 10}h scheduled in week ${week} (maximum 48h)`,
        });
      }
    }
  }

  return conflicts;
}
