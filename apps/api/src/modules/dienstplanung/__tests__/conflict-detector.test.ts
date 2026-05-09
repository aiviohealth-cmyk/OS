import { describe, it, expect } from "vitest";
import {
  detectConflicts,
  type ShiftSlot,
  type AvailabilityRecord,
} from "../services/conflict-detector.js";

function makeShift(overrides: Partial<ShiftSlot> = {}): ShiftSlot {
  return {
    id: "shift-1",
    staffId: "staff-1",
    shiftDate: "2026-05-01",
    shiftType: "morning",
    startTime: "07:00",
    endTime: "15:00",
    ...overrides,
  };
}

describe("detectConflicts", () => {
  it("returns empty array when no shifts", () => {
    expect(detectConflicts([], [])).toEqual([]);
  });

  it("returns empty array when shifts have no issues", () => {
    const shifts = [
      makeShift({
        id: "s1",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "07:00",
        endTime: "15:00",
      }),
      makeShift({
        id: "s2",
        staffId: "staff-2",
        shiftDate: "2026-05-01",
        startTime: "15:00",
        endTime: "23:00",
      }),
    ];
    expect(detectConflicts(shifts, [])).toEqual([]);
  });

  it("detects DOUBLE_BOOKED when same staff has overlapping shifts on same day", () => {
    const shifts: ShiftSlot[] = [
      makeShift({
        id: "s1",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "07:00",
        endTime: "15:00",
      }),
      makeShift({
        id: "s2",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "12:00",
        endTime: "20:00",
      }),
    ];
    const conflicts = detectConflicts(shifts, []);
    expect(conflicts.some((c) => c.type === "DOUBLE_BOOKED")).toBe(true);
  });

  it("does not flag DOUBLE_BOOKED for consecutive non-overlapping shifts", () => {
    const shifts: ShiftSlot[] = [
      makeShift({
        id: "s1",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "07:00",
        endTime: "15:00",
      }),
      makeShift({
        id: "s2",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "15:00",
        endTime: "23:00",
      }),
    ];
    const conflicts = detectConflicts(shifts, []);
    expect(conflicts.filter((c) => c.type === "DOUBLE_BOOKED")).toHaveLength(0);
  });

  it("detects UNAVAILABLE when staff has shift on vacation day", () => {
    const shifts = [
      makeShift({ id: "s1", staffId: "staff-1", shiftDate: "2026-05-10" }),
    ];
    const availability: AvailabilityRecord[] = [
      {
        staffId: "staff-1",
        availabilityDate: "2026-05-10",
        availabilityType: "vacation",
      },
    ];
    const conflicts = detectConflicts(shifts, availability);
    expect(conflicts.some((c) => c.type === "UNAVAILABLE")).toBe(true);
  });

  it("detects UNAVAILABLE when staff has shift on sick day", () => {
    const shifts = [
      makeShift({ id: "s1", staffId: "staff-1", shiftDate: "2026-05-15" }),
    ];
    const availability: AvailabilityRecord[] = [
      {
        staffId: "staff-1",
        availabilityDate: "2026-05-15",
        availabilityType: "sick",
      },
    ];
    const conflicts = detectConflicts(shifts, availability);
    expect(conflicts.some((c) => c.type === "UNAVAILABLE")).toBe(true);
  });

  it("does not flag UNAVAILABLE for requested_off availability type", () => {
    const shifts = [
      makeShift({ id: "s1", staffId: "staff-1", shiftDate: "2026-05-15" }),
    ];
    const availability: AvailabilityRecord[] = [
      {
        staffId: "staff-1",
        availabilityDate: "2026-05-15",
        availabilityType: "requested_off",
      },
    ];
    const conflicts = detectConflicts(shifts, availability);
    expect(conflicts.filter((c) => c.type === "UNAVAILABLE")).toHaveLength(0);
  });

  it("detects REST_PERIOD when gap between shifts is less than 11 hours", () => {
    const shifts: ShiftSlot[] = [
      makeShift({
        id: "s1",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "14:00",
        endTime: "22:00",
      }),
      makeShift({
        id: "s2",
        staffId: "staff-1",
        shiftDate: "2026-05-02",
        startTime: "06:00",
        endTime: "14:00",
      }),
    ];
    const conflicts = detectConflicts(shifts, []);
    expect(conflicts.some((c) => c.type === "REST_PERIOD")).toBe(true);
  });

  it("does not flag REST_PERIOD when gap is at least 11 hours", () => {
    const shifts: ShiftSlot[] = [
      makeShift({
        id: "s1",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "06:00",
        endTime: "14:00",
      }),
      makeShift({
        id: "s2",
        staffId: "staff-1",
        shiftDate: "2026-05-02",
        startTime: "01:00",
        endTime: "09:00",
      }),
    ];
    const conflicts = detectConflicts(shifts, []);
    expect(conflicts.filter((c) => c.type === "REST_PERIOD")).toHaveLength(0);
  });

  it("detects OVERTIME_WEEKLY when staff exceeds 48h in a week", () => {
    const shifts: ShiftSlot[] = [];
    // 7 x 8h shifts in the same ISO week (Mon 2026-05-04 to Sun 2026-05-10) = 56h
    const dates = [
      "2026-05-04",
      "2026-05-05",
      "2026-05-06",
      "2026-05-07",
      "2026-05-08",
      "2026-05-09",
      "2026-05-10",
    ];
    dates.forEach((d, i) => {
      shifts.push(
        makeShift({
          id: `s${i}`,
          staffId: "staff-1",
          shiftDate: d,
          startTime: "07:00",
          endTime: "15:00",
        }),
      );
    });
    const conflicts = detectConflicts(shifts, []);
    expect(conflicts.some((c) => c.type === "OVERTIME_WEEKLY")).toBe(true);
  });

  it("handles multiple staff independently without cross-contamination", () => {
    const shifts: ShiftSlot[] = [
      makeShift({ id: "s1", staffId: "staff-1", shiftDate: "2026-05-10" }),
      makeShift({ id: "s2", staffId: "staff-2", shiftDate: "2026-05-10" }),
    ];
    const availability: AvailabilityRecord[] = [
      {
        staffId: "staff-1",
        availabilityDate: "2026-05-10",
        availabilityType: "vacation",
      },
    ];
    const conflicts = detectConflicts(shifts, availability);
    const affectedStaff = conflicts.map((c) => c.staffId);
    expect(affectedStaff).toContain("staff-1");
    expect(affectedStaff).not.toContain("staff-2");
  });

  it("handles overnight shifts for double-booking detection", () => {
    // Both shifts start on the same date and overlap: 22:00-06:00 and 23:00-03:00
    const shifts: ShiftSlot[] = [
      makeShift({
        id: "s1",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "22:00",
        endTime: "06:00",
      }),
      makeShift({
        id: "s2",
        staffId: "staff-1",
        shiftDate: "2026-05-01",
        startTime: "23:00",
        endTime: "03:00",
      }),
    ];
    const conflicts = detectConflicts(shifts, []);
    expect(conflicts.some((c) => c.type === "DOUBLE_BOOKED")).toBe(true);
  });
});
