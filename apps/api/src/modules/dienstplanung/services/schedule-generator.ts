import { db } from "@aivio/db";
import { staff, shiftTemplates, availability, shifts, eq, and, isNull, gte, lte } from "@aivio/db";
import type { Shift } from "@aivio/db";
import { detectConflicts } from "./conflict-detector.js";

type GenerateOptions = { year: number; month: number; dryRun?: boolean };
type GenerateResult = {
  generated: number;
  skipped: number;
  conflicts: ReturnType<typeof detectConflicts>;
  shifts: Shift[];
};

export class ScheduleGeneratorService {
  constructor(private tenantId: string) {}

  async generate(options: GenerateOptions): Promise<GenerateResult> {
    const { year, month, dryRun = false } = options;

    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const lastDay = new Date(Date.UTC(year, month, 0));
    const dateFrom = firstDay.toISOString().split("T")[0]!;
    const dateTo = lastDay.toISOString().split("T")[0]!;

    const [templates, activeStaff, monthAvail, existing] = await Promise.all([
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
    ]);

    if (templates.length === 0 || activeStaff.length === 0) {
      return { generated: 0, skipped: 0, conflicts: [], shifts: [] };
    }

    const unavailableSet = new Set<string>();
    for (const a of monthAvail) {
      // training counts as unavailable — staff in Fortbildung are not available for patient care
      if (["unavailable", "sick", "vacation", "training"].includes(a.availabilityType)) {
        unavailableSet.add(`${a.staffId}|${a.availabilityDate}`);
      }
    }

    const existingKeys = new Set(existing.map((s) => `${s.staffId}|${s.shiftDate}|${s.shiftType}`));

    type DraftShiftInsert = {
      tenantId: string;
      staffId: string;
      templateId: string;
      shiftDate: string;
      shiftType: Shift["shiftType"];
      startTime: string;
      endTime: string;
      status: "draft";
    };
    const toCreate: DraftShiftInsert[] = [];
    let skipped = 0;

    let templateIdx = 0;
    for (let d = new Date(firstDay); d <= lastDay; d.setUTCDate(d.getUTCDate() + 1)) {
      const dateStr = d.toISOString().split("T")[0]!;
      const template = templates[templateIdx % templates.length]!;
      templateIdx++;

      for (const member of activeStaff) {
        const key = `${member.id}|${dateStr}|${template.shiftType}`;
        if (unavailableSet.has(`${member.id}|${dateStr}`) || existingKeys.has(key)) {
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
}
