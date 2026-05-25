import { db } from "../client.js";
import { staff as staffTable, type Staff, type NewStaff } from "../schema/staff.js";
import { tenants } from "../schema/tenants.js";
import {
  shifts,
  Shift,
  type NewShift,
  availability as availabilityTable,
  Availability,
  type NewAvailability,
} from "../schema/shifts.js";
import { tours, type Tour, NewTour } from "../schema/tours.js";
import { visits } from "../schema/visits.js";
import { patients } from "../schema/patients.js";
import { eq, and } from "drizzle-orm";
import { scryptSync, randomBytes } from "node:crypto";
import { users, NewUser } from "../schema/users.js";

const DEFAULT_TENANT_ID = "sonnenschein-demo-001";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

// Helper to get date range
function getDateRange() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed

  // Previous month
  const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
  const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

  const prevMonthStart = new Date(prevYear, prevMonth, 1);
  const prevMonthEnd = new Date(currentYear, currentMonth, 0);

  // Current month
  const currentMonthStart = new Date(currentYear, currentMonth, 1);
  const currentMonthEnd = new Date(currentYear, currentMonth + 1, 0);

  return {
    prevMonth: { start: prevMonthStart, end: prevMonthEnd },
    currentMonth: { start: currentMonthStart, end: currentMonthEnd },
  };
}

async function seedDienstplanungDemo(overrideTenantId?: string) {
  const TENANT_ID = overrideTenantId ?? DEFAULT_TENANT_ID;
  console.log("🌱 Seeding Dienstplanung demo data...");
  console.log(`   Using tenant: ${TENANT_ID}`);

  // 0. Ensure tenant exists (required for FK constraint)
  console.log("  → Ensuring demo tenant exists...");
  await db
    .insert(tenants)
    .values({
      id: TENANT_ID,
      name: "Sonnenschein Pflegedienst (Demo)",
      slug: "sonnenschein-demo",
      bundesland: "NRW",
    })
    .onConflictDoNothing();
  console.log("✅ Demo tenant ready");

  // 1. Seed demo staff (8 employees with different profiles)
  console.log("  → Creating staff members...");
  const staffData: NewStaff[] = [
    {
      tenantId: TENANT_ID,
      firstName: "Sabine",
      lastName: "Müller",
      dateOfBirth: "1985-03-15",
      gender: "female",
      phone: "+49 171 2345678",
      email: "sabine.mueller@sonnenschein.pflege",
      street: "Hauptstraße",
      houseNumber: "42",
      postalCode: "10115",
      city: "Berlin",
      qualifications: ["Pflegefachkraft", "HK", "Wundmanagerin"],
      employmentType: "vollzeit",
      weeklyHours: "40",
      startDate: "2022-01-01",
      status: "active",
      availability: {
        mon: [{ start: "06:00", end: "14:30" }],
        tue: [{ start: "06:00", end: "14:30" }],
        wed: [{ start: "06:00", end: "14:30" }],
        thu: [{ start: "06:00", end: "14:30" }],
        fri: [{ start: "06:00", end: "14:30" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Thomas",
      lastName: "Schmidt",
      dateOfBirth: "1978-07-22",
      gender: "male",
      phone: "+49 172 3456789",
      email: "thomas.schmidt@sonnenschein.pflege",
      street: "Bergstraße",
      houseNumber: "15",
      postalCode: "10117",
      city: "Berlin",
      qualifications: ["Pflegefachkraft", "Praxisanleiter"],
      employmentType: "vollzeit",
      weeklyHours: "40",
      startDate: "2020-06-01",
      status: "active",
      availability: {
        mon: [{ start: "13:00", end: "21:30" }],
        tue: [{ start: "13:00", end: "21:30" }],
        wed: [{ start: "13:00", end: "21:30" }],
        thu: [{ start: "13:00", end: "21:30" }],
        fri: [{ start: "13:00", end: "21:30" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Andrea",
      lastName: "Weber",
      dateOfBirth: "1990-11-08",
      gender: "female",
      phone: "+49 173 4567890",
      email: "andrea.weber@sonnenschein.pflege",
      street: "Gartenstraße",
      houseNumber: "8",
      postalCode: "10119",
      city: "Berlin",
      qualifications: ["Pflegefachkraft"],
      employmentType: "teilzeit",
      weeklyHours: "30",
      startDate: "2023-03-15",
      status: "active",
      availability: {
        mon: [{ start: "06:00", end: "14:30" }],
        wed: [{ start: "06:00", end: "14:30" }],
        fri: [{ start: "06:00", end: "14:30" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Michael",
      lastName: "Becker",
      dateOfBirth: "1995-02-14",
      gender: "male",
      phone: "+49 174 5678901",
      email: "michael.becker@sonnenschein.pflege",
      street: "Kirchstraße",
      houseNumber: "23",
      postalCode: "10178",
      city: "Berlin",
      qualifications: ["Pflegehilfskraft"],
      employmentType: "teilzeit",
      weeklyHours: "25",
      startDate: "2024-01-10",
      status: "active",
      availability: {
        tue: [{ start: "06:00", end: "14:30" }],
        thu: [{ start: "06:00", end: "14:30" }],
        fri: [{ start: "06:00", end: "14:30" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Petra",
      lastName: "Hoffmann",
      dateOfBirth: "1968-09-30",
      gender: "female",
      phone: "+49 175 6789012",
      email: "petra.hoffmann@sonnenschein.pflege",
      street: "Schulstraße",
      houseNumber: "5",
      postalCode: "10243",
      city: "Berlin",
      qualifications: ["Pflegefachkraft", "Fachkraft für Palliative Care"],
      employmentType: "teilzeit",
      weeklyHours: "20",
      startDate: "2019-08-01",
      status: "active",
      availability: {
        mon: [{ start: "06:00", end: "14:30" }],
        tue: [{ start: "06:00", end: "14:30" }],
        wed: [{ start: "06:00", end: "14:30" }],
        thu: [{ start: "06:00", end: "14:30" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Julia",
      lastName: "Klein",
      dateOfBirth: "1998-05-19",
      gender: "female",
      phone: "+49 176 7890123",
      email: "julia.klein@sonnenschein.pflege",
      street: "Bahnhofstraße",
      houseNumber: "12",
      postalCode: "10365",
      city: "Berlin",
      qualifications: ["Alltagsbegleiter"],
      employmentType: "minijob",
      weeklyHours: "10",
      startDate: "2024-09-01",
      status: "active",
      availability: {
        mon: [{ start: "08:00", end: "12:00" }],
        wed: [{ start: "08:00", end: "12:00" }],
        fri: [{ start: "08:00", end: "12:00" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Stefan",
      lastName: "Wagner",
      dateOfBirth: "1982-12-03",
      gender: "male",
      phone: "+49 177 8901234",
      email: "stefan.wagner@sonnenschein.pflege",
      street: "Mozartstraße",
      houseNumber: "34",
      postalCode: "10405",
      city: "Berlin",
      qualifications: ["Pflegefachkraft", "Demenzbeauftragter"],
      employmentType: "vollzeit",
      weeklyHours: "40",
      startDate: "2021-04-01",
      status: "active",
      availability: {
        mon: [{ start: "13:00", end: "21:30" }],
        tue: [{ start: "13:00", end: "21:30" }],
        wed: [{ start: "13:00", end: "21:30" }],
        thu: [{ start: "13:00", end: "21:30" }],
        fri: [{ start: "13:00", end: "21:30" }],
      },
    },
    {
      tenantId: TENANT_ID,
      firstName: "Monika",
      lastName: "Schulz",
      dateOfBirth: "1975-06-27",
      gender: "female",
      phone: "+49 178 9012345",
      email: "monika.schulz@sonnenschein.pflege",
      street: "Lindenstraße",
      houseNumber: "19",
      postalCode: "10435",
      city: "Berlin",
      qualifications: ["Pflegefachkraft", "Ernährungsberatung"],
      employmentType: "vollzeit",
      weeklyHours: "38",
      startDate: "2018-11-15",
      status: "active",
      availability: {
        mon: [{ start: "06:00", end: "14:30" }],
        tue: [{ start: "06:00", end: "14:30" }],
        wed: [{ start: "06:00", end: "14:30" }],
        thu: [{ start: "06:00", end: "14:30" }],
        fri: [{ start: "06:00", end: "12:30" }],
      },
    },
  ];

  // Idempotent staff insert: check by (tenantId, email) before inserting.
  // This prevents duplicate staff records when the seed runs multiple times.
  // The partial unique index (tenant_id, email) WHERE deleted_at IS NULL (migration 0089)
  // enforces this at the DB level; this code-level check provides defence-in-depth.
  const insertedStaff: Staff[] = [];
  for (const s of staffData) {
    const [existing] = await db
      .select()
      .from(staffTable)
      .where(and(eq(staffTable.tenantId, TENANT_ID), eq(staffTable.email, s.email!)))
      .limit(1);
    if (existing) {
      insertedStaff.push(existing);
    } else {
      const [created] = await db
        .insert(staffTable)
        .values(s as any)
        .returning();
      if (created) insertedStaff.push(created);
    }
  }
  console.log(`✅ Staff seeded/found: ${insertedStaff.length} members`);

  // 2. Create user accounts for staff (for self-service demo)
  console.log("  → Creating user accounts for staff...");
  const demoPassword = "Demo2026!";
  const userPromises = insertedStaff.slice(0, 3).map((s, idx) =>
    db
      .insert(users)
      .values({
        tenantId: TENANT_ID,
        email: s.email!,
        passwordHash: hashPassword(demoPassword),
        firstName: s.firstName,
        lastName: s.lastName,
        role: "caregiver",
        active: true,
      })
      .onConflictDoNothing()
  );
  await Promise.all(userPromises);
  console.log(`✅ Created ${insertedStaff.slice(0, 3).length} user accounts for self-service demo`);

  // 3. Seed availability entries (for self-service demo)
  console.log("  → Creating availability entries...");
  const { currentMonth } = getDateRange();
  const availabilityData: NewAvailability[] = [];

  // Sabine Müller - vacation request
  availabilityData.push({
    tenantId: TENANT_ID,
    staffId: insertedStaff[0]!.id,
    availabilityDate: new Date(currentMonth.start.getFullYear(), currentMonth.start.getMonth(), 15)
      .toISOString()
      .split("T")[0]!,
    availabilityType: "requested_off",
    note: "Urlaubsantrag",
  });

  // Thomas Schmidt - sick day
  availabilityData.push({
    tenantId: TENANT_ID,
    staffId: insertedStaff[1]!.id,
    availabilityDate: new Date(currentMonth.start.getFullYear(), currentMonth.start.getMonth(), 20)
      .toISOString()
      .split("T")[0]!,
    availabilityType: "sick",
    note: "Krankmeldung",
  });

  // Andrea Weber - training
  availabilityData.push({
    tenantId: TENANT_ID,
    staffId: insertedStaff[2]!.id,
    availabilityDate: new Date(currentMonth.start.getFullYear(), currentMonth.start.getMonth(), 10)
      .toISOString()
      .split("T")[0]!,
    availabilityType: "training",
    startTime: "08:00",
    endTime: "12:00",
    note: "Fortbildung Wundmanagement",
  });

  await db.insert(availabilityTable).values(availabilityData).onConflictDoNothing();
  console.log(`✅ Availability entries seeded: ${availabilityData.length}`);

  // 4. Get existing tours to link with shifts
  let existingTours: Tour[] = [];
  try {
    console.log("  → Fetching existing tours...");
    existingTours = await db.select().from(tours).where(eq(tours.tenantId, TENANT_ID)).limit(10);
    console.log(`ℹ️  Found ${existingTours.length} existing tours`);
  } catch (err) {
    console.log(`ℹ️  Skipping tour fetch (schema mismatch on staging): ${err}`);
  }

  // 5. Seed shifts for current and previous month
  console.log("  → Creating shifts...");
  const shiftData: NewShift[] = [];
  const shiftTypes = ["morning", "afternoon", "evening", "night"] as const;
  const timeRanges = {
    morning: { start: "06:00", end: "14:30" },
    afternoon: { start: "13:00", end: "21:30" },
    evening: { start: "15:00", end: "23:00" },
    night: { start: "21:00", end: "07:00" },
  };

  // Create shifts for previous month and current month
  const months = [getDateRange().prevMonth, getDateRange().currentMonth];
  let shiftCount = 0;

  for (const monthRange of months) {
    const daysInMonth = monthRange.end.getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const shiftDate = new Date(monthRange.start.getFullYear(), monthRange.start.getMonth(), day);
      const dayOfWeek = shiftDate.getDay();

      // Skip creating all shifts - only create some days to have variety
      if (day % 2 === 0) continue; // Every other day

      // Morning shift - Sabine Müller
      shiftData.push({
        tenantId: TENANT_ID,
        staffId: insertedStaff[0]!.id,
        shiftDate: shiftDate.toISOString().split("T")[0]!,
        shiftType: "morning",
        startTime: timeRanges.morning.start,
        endTime: timeRanges.morning.end,
        status: "published",
        notes: day % 5 === 0 ? "Mit Tour 1 verknüpft" : undefined,
      });
      shiftCount++;

      // Afternoon shift - Thomas Schmidt
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        shiftData.push({
          tenantId: TENANT_ID,
          staffId: insertedStaff[1]!.id,
          shiftDate: shiftDate.toISOString().split("T")[0]!,
          shiftType: "afternoon",
          startTime: timeRanges.afternoon.start,
          endTime: timeRanges.afternoon.end,
          status: "published",
          notes: "Mit Tour 2 verknüpft",
        });
        shiftCount++;
      }

      // Morning shift - Andrea Weber (Mon, Wed, Fri)
      if ([1, 3, 5].includes(dayOfWeek)) {
        shiftData.push({
          tenantId: TENANT_ID,
          staffId: insertedStaff[2]!.id,
          shiftDate: shiftDate.toISOString().split("T")[0]!,
          shiftType: "morning",
          startTime: timeRanges.morning.start,
          endTime: timeRanges.morning.end,
          status: "published",
        });
        shiftCount++;
      }

      // Morning shift - Michael Becker (Tue, Thu) — ensures 6th visible row in grid
      if ([2, 4].includes(dayOfWeek)) {
        shiftData.push({
          tenantId: TENANT_ID,
          staffId: insertedStaff[3]!.id,
          shiftDate: shiftDate.toISOString().split("T")[0]!,
          shiftType: "morning",
          startTime: timeRanges.morning.start,
          endTime: timeRanges.morning.end,
          status: "published",
        });
        shiftCount++;
      }

      // Evening shift - Stefan Wagner
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        shiftData.push({
          tenantId: TENANT_ID,
          staffId: insertedStaff[6]!.id,
          shiftDate: shiftDate.toISOString().split("T")[0]!,
          shiftType: "evening",
          startTime: timeRanges.evening.start,
          endTime: timeRanges.evening.end,
          status: "draft",
        });
        shiftCount++;
      }

      // Morning shift - Monika Schulz
      if (dayOfWeek !== 6 && dayOfWeek !== 0) {
        shiftData.push({
          tenantId: TENANT_ID,
          staffId: insertedStaff[7]!.id,
          shiftDate: shiftDate.toISOString().split("T")[0]!,
          shiftType: "morning",
          startTime: timeRanges.morning.start,
          endTime: timeRanges.morning.end,
          status: "published",
          notes: "Mit Tour 3 verknüpft",
        });
        shiftCount++;
      }
    }
  }

  // Insert shifts in batches (idempotent — skip existing rows)
  const batchSize = 100;
  for (let i = 0; i < shiftData.length; i += batchSize) {
    const batch = shiftData.slice(i, i + batchSize);
    await db.insert(shifts).values(batch).onConflictDoNothing();
  }
  console.log(`✅ Shifts seeded: ${shiftData.length}`);

  // 6. Link some shifts to existing tours (Tour-Verknüpfung)
  if (existingTours.length > 0 && shiftData.length > 0) {
    console.log("  → Linking shifts to tours...");
    const toursToLink = existingTours.slice(0, 3);

    for (const tour of toursToLink) {
      // Find a shift on the same date for the same staff member
      const matchingShifts = await db
        .select()
        .from(shifts)
        .where(eq(shifts.staffId, tour.staffId!))
        .limit(1);

      if (matchingShifts.length > 0) {
        // Update tour with shift reference (if schema supports it)
        console.log(`ℹ️  Tour ${tour.id} could be linked to shift ${matchingShifts[0]?.id}`);
      }
    }
    console.log("✅ Tour-Shift links processed");
  }

  console.log("\n✅ Dienstplanung demo seed complete!");
  console.log(`   Staff: ${insertedStaff.length}`);
  console.log(`   Shifts: ${shiftData.length}`);
  console.log(`   Availability entries: ${availabilityData.length}`);
  console.log("\n   Demo credentials for self-service:");
  console.log(`   Email: sabine.mueller@sonnenschein.pflege / ${demoPassword}`);
}

// Export for use in other scripts
export default seedDienstplanungDemo;

// Run if executed directly — reads DIENSTPLANUNG_TENANT_ID env var to target a specific tenant
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  const tenantId = process.env["DIENSTPLANUNG_TENANT_ID"];
  seedDienstplanungDemo(tenantId).catch((err) => {
    console.error("❌ Dienstplanung demo seed failed:", err);
    process.exit(1);
  });
}
