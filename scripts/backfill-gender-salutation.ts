import { db } from "@/db";
import { patients, staff } from "@/db/schema";
import { eq, and, isNull, notIn } from "drizzle-orm";

// Migration Log table
const migrationLog = {
  id: "text".primaryKey().default("gen_random_uuid()"),
  tableName: "text".notNull(),
  recordId: "text".notNull(),
  fieldName: "text".notNull(),
  oldValue: "text",
  newValue: "text",
  reason: "text".notNull(),
  migratedAt: "timestamp".notNull().defaultNow(),
};

// Define the backfill logic
async function backfillGenderSalutation() {
  console.log("Starting gender and salutation backfill...");

  // Track total updates
  let totalUpdates = 0;

  // Process patients table
  console.log("Processing patients table...");
  const patientUpdates = await processPatients();
  totalUpdates += patientUpdates;

  // Process staff table
  console.log("Processing staff table...");
  const staffUpdates = await processStaff();
  totalUpdates += staffUpdates;

  console.log(`\nBackfill completed. Total updates: ${totalUpdates}`);
}

// Process patients table
async function processPatients(): Promise<number> {
  let updates = 0;

  // Rule 1: Derive salutation from gender
  const genderToSalutation = await db
    .select({
      id: patients.id,
      gender: patients.gender,
      salutation: patients.salutation,
    })
    .from(patients)
    .where(and(isNull(patients.salutation), eq(patients.gender, "male")));

  for (const patient of genderToSalutation) {
    await db
      .update(patients)
      .set({ salutation: "herr" })
      .where(eq(patients.id, patient.id));

    // Log the change
    await logMigration(
      "patients",
      patient.id,
      "salutation",
      patient.salutation,
      "herr",
      "gender=male",
    );
    updates++;
  }

  const genderToSalutationFemale = await db
    .select({
      id: patients.id,
      gender: patients.gender,
      salutation: patients.salutation,
    })
    .from(patients)
    .where(and(isNull(patients.salutation), eq(patients.gender, "female")));

  for (const patient of genderToSalutationFemale) {
    await db
      .update(patients)
      .set({ salutation: "frau" })
      .where(eq(patients.id, patient.id));

    // Log the change
    await logMigration(
      "patients",
      patient.id,
      "salutation",
      patient.salutation,
      "frau",
      "gender=female",
    );
    updates++;
  }

  const genderToSalutationOther = await db
    .select({
      id: patients.id,
      gender: patients.gender,
      salutation: patients.salutation,
    })
    .from(patients)
    .where(
      and(
        isNull(patients.salutation),
        // Not male or female
        notIn(patients.gender, ["male", "female"]),
      ),
    );

  for (const patient of genderToSalutationOther) {
    await db
      .update(patients)
      .set({ salutation: "keine_angabe" })
      .where(eq(patients.id, patient.id));

    // Log the change
    await logMigration(
      "patients",
      patient.id,
      "salutation",
      patient.salutation,
      "keine_angabe",
      "gender not male/female",
    );
    updates++;
  }

  // Rule 2: Derive gender from salutation
  const salutationToGenderMale = await db
    .select({
      id: patients.id,
      gender: patients.gender,
      salutation: patients.salutation,
    })
    .from(patients)
    .where(and(isNull(patients.gender), eq(patients.salutation, "herr")));

  for (const patient of salutationToGenderMale) {
    await db
      .update(patients)
      .set({ gender: "male" })
      .where(eq(patients.id, patient.id));

    // Log the change
    await logMigration(
      "patients",
      patient.id,
      "gender",
      patient.gender,
      "male",
      "salutation=herr",
    );
    updates++;
  }

  const salutationToGenderFemale = await db
    .select({
      id: patients.id,
      gender: patients.gender,
      salutation: patients.salutation,
    })
    .from(patients)
    .where(and(isNull(patients.gender), eq(patients.salutation, "frau")));

  for (const patient of salutationToGenderFemale) {
    await db
      .update(patients)
      .set({ gender: "female" })
      .where(eq(patients.id, patient.id));

    // Log the change
    await logMigration(
      "patients",
      patient.id,
      "gender",
      patient.gender,
      "female",
      "salutation=frau",
    );
    updates++;
  }

  return updates;
}

// Process staff table
async function processStaff(): Promise<number> {
  let updates = 0;

  // Rule 1: Derive salutation from gender
  const genderToSalutation = await db
    .select({
      id: staff.id,
      gender: staff.gender,
      salutation: staff.salutation,
    })
    .from(staff)
    .where(and(isNull(staff.salutation), eq(staff.gender, "male")));

  for (const member of genderToSalutation) {
    await db
      .update(staff)
      .set({ salutation: "herr" })
      .where(eq(staff.id, member.id));

    // Log the change
    await logMigration(
      "staff",
      member.id,
      "salutation",
      member.salutation,
      "herr",
      "gender=male",
    );
    updates++;
  }

  const genderToSalutationFemale = await db
    .select({
      id: staff.id,
      gender: staff.gender,
      salutation: staff.salutation,
    })
    .from(staff)
    .where(and(isNull(staff.salutation), eq(staff.gender, "female")));

  for (const member of genderToSalutationFemale) {
    await db
      .update(staff)
      .set({ salutation: "frau" })
      .where(eq(staff.id, member.id));

    // Log the change
    await logMigration(
      "staff",
      member.id,
      "salutation",
      member.salutation,
      "frau",
      "gender=female",
    );
    updates++;
  }

  const genderToSalutationOther = await db
    .select({
      id: staff.id,
      gender: staff.gender,
      salutation: staff.salutation,
    })
    .from(staff)
    .where(
      and(
        isNull(staff.salutation),
        // Not male or female
        notIn(staff.gender, ["male", "female"]),
      ),
    );

  for (const member of genderToSalutationOther) {
    await db
      .update(staff)
      .set({ salutation: "keine_angabe" })
      .where(eq(staff.id, member.id));

    // Log the change
    await logMigration(
      "staff",
      member.id,
      "salutation",
      member.salutation,
      "keine_angabe",
      "gender not male/female",
    );
    updates++;
  }

  // Rule 2: Derive gender from salutation
  const salutationToGenderMale = await db
    .select({
      id: staff.id,
      gender: staff.gender,
      salutation: staff.salutation,
    })
    .from(staff)
    .where(and(isNull(staff.gender), eq(staff.salutation, "herr")));

  for (const member of salutationToGenderMale) {
    await db
      .update(staff)
      .set({ gender: "male" })
      .where(eq(staff.id, member.id));

    // Log the change
    await logMigration(
      "staff",
      member.id,
      "gender",
      member.gender,
      "male",
      "salutation=herr",
    );
    updates++;
  }

  const salutationToGenderFemale = await db
    .select({
      id: staff.id,
      gender: staff.gender,
      salutation: staff.salutation,
    })
    .from(staff)
    .where(and(isNull(staff.gender), eq(staff.salutation, "frau")));

  for (const member of salutationToGenderFemale) {
    await db
      .update(staff)
      .set({ gender: "female" })
      .where(eq(staff.id, member.id));

    // Log the change
    await logMigration(
      "staff",
      member.id,
      "gender",
      member.gender,
      "female",
      "salutation=frau",
    );
    updates++;
  }

  return updates;
}

// Log migration changes
async function logMigration(
  tableName: string,
  recordId: string,
  fieldName: string,
  oldValue: string | null,
  newValue: string,
  reason: string,
) {
  // In a real scenario, you would insert into a migration_log table
  // For now, we'll just log to console
  console.log(
    `MIGRATION: ${tableName}.${fieldName} updated for ID ${recordId}: '${oldValue}' -> '${newValue}' (Reason: ${reason})`,
  );
}

// Run the backfill
backfillGenderSalutation().catch(console.error);
