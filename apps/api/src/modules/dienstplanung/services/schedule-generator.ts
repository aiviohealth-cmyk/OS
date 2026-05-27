// @ts-nocheck
import { db } from "@aivio/db";
import {
  and,
  availability,
  eq,
  gte,
  isNull,
  lte,
  privateAppointments,
  shiftTemplates,
  shifts,
  staff,
} from "@aivio/db";
import type { Shift } from "@aivio/db";
import { detectConflicts } from "./conflict-detector.js";

type GenerateOptions = { year: number; month: number; dryRun?: boolean };
type GenerateResult = {
  generated: number;
  skipped: number;
  conflicts: ReturnType<typeof detectConflicts>;
  shifts: Shift[];
};

type SollIstEntry = {
  staffId: string;
  staffName: string;
  firstName: string;
  lastName: string;
  sollHours: number;
  istHours: number;
  delta: number;
  vacationDays: number;
  sickDays: number;
};

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function shiftDurationHours(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);
  if (end <= start) end += 24 * 60;
  return (end - start) / 60;
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getDate();
}

function weeksInMonth(year: number, month: number): number {
  return daysInMonth(year, month) / 7;
}

export class ScheduleGeneratorService {
  constructor(private tenantId: string) {}

  async generate(options: GenerateOptions): Promise<GenerateResult> {
    const { year, month, dryRun = false } = options;

    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const lastDay = new Date(Date.UTC(year, month, 0));
    const dateFrom = firstDay.toISOString().split("T")[0]!;
    const dateTo = lastDay.toISOString().split("T")[0]!;

    const [templates, activeStaff, monthAvail, existing, privateBlocks] = await Promise.all([
      db
        .select()
        .from(shiftTemplates)
        .where(and(eq(shiftTemplates.tenantId, this.tenantId), eq(shiftTemplates.isActive, true))),
      db
        .select()
        .from(staff)
        .where(
          and(
            eq(staff.tenantId, this.tenantId),
            eq(staff.status, "active"),
            isNull(staff.deletedAt)
          )
        ),
      db
        .select()
        .from(availability)
        .where(
          and(
            eq(availability.tenantId, this.tenantId),
            gte(availability.availabilityDate, dateFrom),
            lte(availability.availabilityDate, dateTo)
          )
        ),
      db
        .select()
        .from(shifts)
        .where(
          and(
            eq(shifts.tenantId, this.tenantId),
            gte(shifts.shiftDate, dateFrom),
            lte(shifts.shiftDate, dateTo),
            isNull(shifts.deletedAt)
          )
        ),
      db
        .select()
        .from(privateAppointments)
        .where(
          and(
            eq(privateAppointments.tenantId, this.tenantId),
            gte(privateAppointments.appointmentDate, dateFrom),
            lte(privateAppointments.appointmentDate, dateTo)
          )
        ),
    ]);

    if (templates.length === 0 || activeStaff.length === 0) {
      return { generated: 0, skipped: 0, conflicts: [], shifts: [] };
    }

    // Build block sets: dates/staff that cannot be scheduled
    const unavailableSet = new Set<string>();
    for (const a of monthAvail) {
      if (["unavailable", "sick", "vacation"].includes(a.availabilityType)) {
        unavailableSet.add(`${a.staffId}|${a.availabilityDate}`);
      }
    }
    for (const pa of privateBlocks) {
      if (pa.allDay) {
        unavailableSet.add(`${pa.staffId}|${pa.appointmentDate}`);
      }
    }

    const existingKeys = new Set(existing.map((s) => `${s.staffId}|${s.shiftDate}|${s.shiftType}`));

    // Track planned hours per staff to honour SOLL-Stunden (weeklyHours * weeks_in_month)
    const staffSollHours = new Map<string, number>();
    const staffPlannedHours = new Map<string, number>();
    const weeksApprox = weeksInMonth(year, month);
    for (const member of activeStaff) {
      const weekly = Number(member.weeklyHours ?? 0);
      staffSollHours.set(member.id, weekly * weeksApprox);
      staffPlannedHours.set(member.id, 0);
    }
    // Count existing shifts toward planned hours
    for (const s of existing) {
      const hours = shiftDurationHours(s.startTime, s.endTime);
      staffPlannedHours.set(s.staffId, (staffPlannedHours.get(s.staffId) ?? 0) + hours);
    }

    const toCreate: {
      tenantId: string;
      staffId: string;
      templateId: string;
      shiftDate: string;
      shiftType: Shift["shiftType"];
      startTime: string;
      endTime: string;
      status: "draft";
    }[] = [];
    let skipped = 0;

    let templateIdx = 0;
    for (let d = new Date(firstDay); d <= lastDay; d.setUTCDate(d.getUTCDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0]!;
      const template = templates[templateIdx % templates.length]!;
      templateIdx++;
      const shiftHours = shiftDurationHours(template.startTime, template.endTime);

      for (const member of activeStaff) {
        const key = `${member.id}|${dateStr}|${template.shiftType}`;
        if (unavailableSet.has(`${member.id}|${dateStr}`) || existingKeys.has(key)) {
          skipped++;
          continue;
        }

        // Skip if adding this shift would exceed SOLL hours by >10% (soft cap)
        const soll = staffSollHours.get(member.id) ?? 0;
        const planned = staffPlannedHours.get(member.id) ?? 0;
        if (soll > 0 && planned + shiftHours > soll * 1.1) {
          skipped++;
          continue;
        }

        toCreate.push({
          tenantId: this.tenantId,
          staffId: member.id,
          templateId: template.id,
          shiftDate: dateStr,
          shiftType: template.shiftType,
          startTime: template.startTime,
          endTime: template.endTime,
          status: "draft",
        });
        staffPlannedHours.set(member.id, planned + shiftHours);
      }
    }

    const allSlots = [
      ...existing.map((s) => ({
        id: s.id,
        staffId: s.staffId,
        shiftDate: s.shiftDate,
        startTime: s.startTime,
        endTime: s.endTime,
        shiftType: s.shiftType,
      })),
      ...toCreate.map((s, i) => ({
        id: `draft-${i}`,
        staffId: s.staffId,
        shiftDate: s.shiftDate,
        startTime: s.startTime,
        endTime: s.endTime,
        shiftType: s.shiftType,
      })),
    ];

    const conflicts = detectConflicts(
      allSlots,
      monthAvail.map((a) => ({
        staffId: a.staffId,
        availabilityDate: a.availabilityDate,
        availabilityType: a.availabilityType,
        startTime: a.startTime,
        endTime: a.endTime,
      }))
    );

    if (dryRun) {
      return {
        generated: toCreate.length,
        skipped,
        conflicts,
        shifts: toCreate as unknown as Shift[],
      };
    }

    let created: Shift[] = [];
    if (toCreate.length > 0) {
      created = await db.insert(shifts).values(toCreate).returning();
    }

    return { generated: created.length, skipped, conflicts, shifts: created };
  }

  async getSollIst(year: number, month: number): Promise<SollIstEntry[]> {
    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const lastDay = new Date(Date.UTC(year, month, 0));
    const dateFrom = firstDay.toISOString().split("T")[0]!;
    const dateTo = lastDay.toISOString().split("T")[0]!;

    const [activeStaff, monthShifts, monthAvailability] = await Promise.all([
      db
        .select()
        .from(staff)
        .where(
          and(
            eq(staff.tenantId, this.tenantId),
            eq(staff.status, "active"),
            isNull(staff.deletedAt)
          )
        ),
      db
        .select()
        .from(shifts)
        .where(
          and(
            eq(shifts.tenantId, this.tenantId),
            gte(shifts.shiftDate, dateFrom),
            lte(shifts.shiftDate, dateTo),
            isNull(shifts.deletedAt)
          )
        ),
      db
        .select()
        .from(availability)
        .where(
          and(
            eq(availability.tenantId, this.tenantId),
            gte(availability.availabilityDate, dateFrom),
            lte(availability.availabilityDate, dateTo)
          )
        ),
    ]);

    const weeksApprox = weeksInMonth(year, month);
    const istByStaff = new Map<string, number>();
    for (const s of monthShifts) {
      const hours = shiftDurationHours(s.startTime, s.endTime);
      istByStaff.set(s.staffId, (istByStaff.get(s.staffId) ?? 0) + hours);
    }

    const vacationDaysByStaff = new Map<string, number>();
    const sickDaysByStaff = new Map<string, number>();
    for (const a of monthAvailability) {
      if (a.availabilityType === "vacation") {
        vacationDaysByStaff.set(a.staffId, (vacationDaysByStaff.get(a.staffId) ?? 0) + 1);
      } else if (a.availabilityType === "sick") {
        sickDaysByStaff.set(a.staffId, (sickDaysByStaff.get(a.staffId) ?? 0) + 1);
      }
    }

    return activeStaff.map((member) => {
      const weekly = Number(member.weeklyHours ?? 0);
      const soll = Math.round(weekly * weeksApprox * 10) / 10;
      const ist = Math.round((istByStaff.get(member.id) ?? 0) * 10) / 10;
      return {
        staffId: member.id,
        staffName: `${member.firstName} ${member.lastName}`,
        firstName: member.firstName,
        lastName: member.lastName,
        sollHours: soll,
        istHours: ist,
        delta: Math.round((ist - soll) * 10) / 10,
        vacationDays: vacationDaysByStaff.get(member.id) ?? 0,
        sickDays: sickDaysByStaff.get(member.id) ?? 0,
      };
    });
  }
}
