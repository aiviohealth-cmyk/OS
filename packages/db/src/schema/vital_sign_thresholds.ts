import { pgTable, text, timestamp, numeric, unique } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";

export const vitalSignThresholds = pgTable(
  "vital_sign_thresholds",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    metric: text("metric").notNull(),
    minValue: numeric("min_value", { precision: 7, scale: 2 }),
    maxValue: numeric("max_value", { precision: 7, scale: 2 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    patientMetricUniq: unique().on(table.patientId, table.metric),
  }),
);

export type VitalSignThreshold = typeof vitalSignThresholds.$inferSelect;
export type NewVitalSignThreshold = typeof vitalSignThresholds.$inferInsert;

export const VITAL_SIGN_DEFAULTS: Record<
  string,
  { min?: number; max?: number }
> = {
  systolic_bp: { min: 90, max: 180 },
  diastolic_bp: { min: 60, max: 110 },
  pulse: { min: 50, max: 100 },
  temperature: { min: 36.0, max: 37.5 },
  blood_glucose: { min: 70, max: 180 },
  o2_saturation: { min: 92, max: 100 },
  weight: {},
  pain_nrs: { max: 4 },
};
