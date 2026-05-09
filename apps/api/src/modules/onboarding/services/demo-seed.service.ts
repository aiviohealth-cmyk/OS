import { randomUUID } from "node:crypto";
import { scryptSync, randomBytes } from "node:crypto";
import {
  db,
  createTenantDb,
  asTenantId,
  tenants,
  users,
  patients,
  staff,
  leistungskomplexe,
  kostentraeger,
  tours,
  visits,
  eq,
  and,
} from "@aivio/db";

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export interface SeedInput {
  tenantId: string;
  tenantName: string;
  adminEmail: string;
  adminPassword: string;
}

export async function seedDemoTenant(input: SeedInput): Promise<void> {
  const tenantId = asTenantId(input.tenantId);
  const tdb = await createTenantDb(tenantId);

  // Admin user
  const existingUser = await tdb
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.tenantId, tenantId), eq(users.email, input.adminEmail)))
    .limit(1);

  if (existingUser.length === 0) {
    await tdb.insert(users).values({
      tenantId,
      email: input.adminEmail,
      passwordHash: hashPassword(input.adminPassword),
      firstName: "Demo",
      lastName: "Admin",
    } as any);
  }

  // Demo Kostenträger (required FK for patients)
  const existingKt = await tdb
    .select({ id: kostentraeger.id })
    .from(kostentraeger)
    .where(eq(kostentraeger.tenantId, tenantId))
    .limit(1);

  let kostentraegerId = existingKt[0]?.id;
  if (!kostentraegerId) {
    const ktRows = await tdb
      .insert(kostentraeger)
      .values({
        tenantId,
        name: "AOK Rheinland/Hamburg",
        ikNummer: "104212505",
        type: "pflegekasse",
        address: {
          street: "Kaiserstr.",
          houseNumber: "1",
          postalCode: "40213",
          city: "Düsseldorf",
        },
        contact: { phone: "0211 1234560", email: "demo@aok-rh.de" },
        active: true,
      } as any)
      .returning({ id: kostentraeger.id });
    kostentraegerId = ktRows[0]!.id;
  }

  // Leistungskomplexe (shared catalog — no tenant_id)
  await db
    .insert(leistungskomplexe)
    .values([
      {
        bundesland: "NRW",
        lkNumber: "01a",
        name: "Kleine Morgentoilette",
        description: "Waschen, Mund-/Zahnpflege, Kämmen (bis 25 Min.)",
        sgbType: "XI",
        basePriceCents: 1620,
        timeMinutes: 25,
        validFrom: "2024-01-01",
        validUntil: null,
      },
      {
        bundesland: "NRW",
        lkNumber: "04",
        name: "Hilfe bei der Nahrungsaufnahme",
        description: "Mundgerechtes Zubereiten und Verabreichen von Mahlzeiten",
        sgbType: "XI",
        basePriceCents: 870,
        timeMinutes: 15,
        validFrom: "2024-01-01",
        validUntil: null,
      },
    ] as any)
    .onConflictDoNothing();

  // 3 sample staff members
  const staffIds: string[] = [];
  const demoStaff = [
    {
      firstName: "Maria",
      lastName: "Hoffmann",
      employmentType: "vollzeit" as const,
    },
    {
      firstName: "Thomas",
      lastName: "Becker",
      employmentType: "teilzeit" as const,
    },
    {
      firstName: "Sabine",
      lastName: "Werner",
      employmentType: "teilzeit" as const,
    },
  ];

  for (const s of demoStaff) {
    const existing = await tdb
      .select({ id: staff.id })
      .from(staff)
      .where(
        and(
          eq(staff.tenantId, tenantId),
          eq(staff.firstName, s.firstName),
          eq(staff.lastName, s.lastName),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      staffIds.push(existing[0]!.id);
    } else {
      const inserted = await tdb
        .insert(staff)
        .values({
          tenantId,
          firstName: s.firstName,
          lastName: s.lastName,
          employmentType: s.employmentType,
          weeklyHours: s.employmentType === "vollzeit" ? "39" : "20",
          startDate: "2024-01-01",
          qualifications: ["Pflegefachkraft"],
        } as any)
        .returning({ id: staff.id });
      staffIds.push(inserted[0]!.id);
    }
  }

  // 5 anonymous DSGVO-compliant sample patients
  const demoPatients = [
    {
      firstName: "Erika",
      lastName: "Mustermann",
      dateOfBirth: "1942-03-15",
      pflegeGrad: "pg3" as const,
      street: "Musterstr.",
      houseNumber: "1",
      postalCode: "40213",
      city: "Düsseldorf",
    },
    {
      firstName: "Hans",
      lastName: "Muster",
      dateOfBirth: "1938-07-22",
      pflegeGrad: "pg4" as const,
      street: "Hauptstr.",
      houseNumber: "12",
      postalCode: "40215",
      city: "Düsseldorf",
    },
    {
      firstName: "Ingrid",
      lastName: "Beispiel",
      dateOfBirth: "1945-11-08",
      pflegeGrad: "pg2" as const,
      street: "Parkweg",
      houseNumber: "5a",
      postalCode: "40217",
      city: "Düsseldorf",
    },
    {
      firstName: "Walter",
      lastName: "Probe",
      dateOfBirth: "1935-01-30",
      pflegeGrad: "pg5" as const,
      street: "Lindenallee",
      houseNumber: "23",
      postalCode: "40219",
      city: "Düsseldorf",
    },
    {
      firstName: "Hildegard",
      lastName: "Demo",
      dateOfBirth: "1950-06-19",
      pflegeGrad: "pg2" as const,
      street: "Gartenstr.",
      houseNumber: "8",
      postalCode: "40221",
      city: "Düsseldorf",
    },
  ];

  const patientIds: string[] = [];
  for (const p of demoPatients) {
    const existing = await tdb
      .select({ id: patients.id })
      .from(patients)
      .where(
        and(
          eq(patients.tenantId, tenantId),
          eq(patients.firstName, p.firstName),
          eq(patients.lastName, p.lastName),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      patientIds.push(existing[0]!.id);
    } else {
      const inserted = await tdb
        .insert(patients)
        .values({
          tenantId,
          firstName: p.firstName,
          lastName: p.lastName,
          dateOfBirth: p.dateOfBirth,
          gender: "female",
          pflegeGrad: p.pflegeGrad,
          pflegeGradSince: "2023-01-01",
          kostentraegerId: kostentraegerId!,
          versichertenNummer: `X${randomUUID().replace(/-/g, "").slice(0, 9)}`,
          street: p.street,
          houseNumber: p.houseNumber,
          postalCode: p.postalCode,
          city: p.city,
          status: "active",
          consentGivenAt: new Date("2024-01-01"),
        } as any)
        .returning({ id: patients.id });
      patientIds.push(inserted[0]!.id);
    }
  }

  // 1 sample Tourenplan (today's tour for first staff member)
  const today = new Date().toISOString().split("T")[0]!;
  if (staffIds[0] && patientIds.length >= 3) {
    const existingTour = await tdb
      .select({ id: tours.id })
      .from(tours)
      .where(
        and(
          eq(tours.tenantId, tenantId),
          eq(tours.staffId, staffIds[0]),
          eq(tours.date, today),
        ),
      )
      .limit(1);

    if (existingTour.length === 0) {
      const tourRows = await tdb
        .insert(tours)
        .values({
          tenantId,
          date: today,
          staffId: staffIds[0],
          notes: "Demo-Tourenplan",
        } as any)
        .returning({ id: tours.id });

      const tourId = tourRows[0]!.id;
      const baseHour = new Date();
      baseHour.setHours(8, 0, 0, 0);

      await tdb.insert(visits).values([
        {
          tenantId,
          tourId,
          patientId: patientIds[0]!,
          staffId: staffIds[0]!,
          scheduledAt: new Date(baseHour.getTime()),
          sortOrder: 0,
        },
        {
          tenantId,
          tourId,
          patientId: patientIds[1]!,
          staffId: staffIds[0]!,
          scheduledAt: new Date(baseHour.getTime() + 45 * 60 * 1000),
          sortOrder: 1,
        },
        {
          tenantId,
          tourId,
          patientId: patientIds[2]!,
          staffId: staffIds[0]!,
          scheduledAt: new Date(baseHour.getTime() + 90 * 60 * 1000),
          sortOrder: 2,
        },
      ] as any);
    }
  }
}

export function buildDemoTenantSlug(name: string): string {
  const base = slugify(name);
  const suffix = randomUUID().split("-")[0];
  return `${base}-${suffix}`;
}
