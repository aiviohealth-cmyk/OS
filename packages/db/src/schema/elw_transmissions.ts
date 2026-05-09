import {
  pgTable,
  text,
  timestamp,
  jsonb,
  pgEnum,
  varchar,
  integer,
  customType,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { elwRecords } from "./elw_records.js";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const elwTransmissionStatusEnum = pgEnum("elw_transmission_status", [
  "sent",
  "acknowledged",
  "rejected",
  "error",
]);

export const elwTransmissions = pgTable("elw_transmissions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  elwRecordId: text("elw_record_id")
    .notNull()
    .references(() => elwRecords.id, { onDelete: "cascade" }),
  kasseIk: varchar("kasse_ik", { length: 9 }).notNull(),
  kasseKimAdresse: varchar("kasse_kim_adresse", { length: 255 }).notNull(),
  attemptNumber: integer("attempt_number").notNull().default(1),
  dtaPayload: bytea("dta_payload").notNull(),
  status: elwTransmissionStatusEnum("status").notNull(),
  gatewayMessageId: varchar("gateway_message_id", { length: 255 }),
  sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  responseAt: timestamp("response_at", { withTimezone: true }),
  responsePayload: jsonb("response_payload"),
});

export type ElwTransmission = typeof elwTransmissions.$inferSelect;
export type NewElwTransmission = typeof elwTransmissions.$inferInsert;
