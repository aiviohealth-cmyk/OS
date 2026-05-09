import {
  pgTable,
  text,
  integer,
  timestamp,
  customType,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { billingPeriods } from "./billing_periods.js";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const dta_files = pgTable("dta_files", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  billingPeriodId: text("billing_period_id")
    .notNull()
    .references(() => billingPeriods.id, { onDelete: "restrict" }),
  kostentraegerIk: text("kostentraeger_ik").notNull(),
  format: text("format").notNull().default("SGB5_302"),
  content: bytea("content"),
  checksum: text("checksum").notNull(),
  fileSizeBytes: integer("file_size_bytes"),
  generatedAt: timestamp("generated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type DTAFile = typeof dta_files.$inferSelect;
export type NewDTAFile = typeof dta_files.$inferInsert;
