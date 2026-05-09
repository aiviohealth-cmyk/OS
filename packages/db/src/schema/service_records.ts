import {
  pgTable,
  text,
  integer,
  timestamp,
  pgEnum,
  uuid,
  foreignKey,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const serviceRecordStatusEnum = pgEnum("service_record_status", [
  "draft",
  "confirmed",
  "billed",
  "cancelled",
]);

export const serviceRecords = pgTable(
  "service_records",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    staffId: text("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "restrict" }),
    visitId: text("visit_id"), // FK to visits (from GRAAAAAA-17)
    lkId: text("lk_id")
      .notNull()
      .references(() => leistungskomplexe.id, { onDelete: "restrict" }),
    performedAt: timestamp("performed_at", { withTimezone: true }).notNull(),
    quantity: integer("quantity").notNull().default(1),
    status: serviceRecordStatusEnum("status").notNull().default("draft"),
    confirmedByStaffId: text("confirmed_by_staff_id").references(
      () => staff.id,
      {
        onDelete: "set null",
      },
    ),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    tenantRls: foreignKey({
      columns: [table.tenantId],
      foreignColumns: [tenants.id],
    }),
  }),
);

export type ServiceRecord = typeof serviceRecords.$inferSelect;
export type NewServiceRecord = typeof serviceRecords.$inferInsert;
