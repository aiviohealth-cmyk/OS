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
import { patients } from "./patients.js";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

export const elwStatusEnum = pgEnum("elw_status", [
  "draft",
  "validated",
  "sent",
  "acknowledged",
  "rejected",
  "corrected",
]);

export const elwSgbParagraphEnum = pgEnum("elw_sgb_paragraph", [
  "36",
  "39",
  "45b",
]);

export const elwRecords = pgTable("elw_records", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  visitId: text("visit_id"),
  sgbParagraph: elwSgbParagraphEnum("sgb_paragraph").notNull(),
  leistungData: jsonb("leistung_data")
    .$type<{
      leistungskomplexe: Array<{
        code: string;
        bezeichnung: string;
        datum: string;
        uhrzeitVon?: string;
        uhrzeitBis?: string;
        anzahl: number;
      }>;
      leistungszeitraumVon: string;
      leistungszeitraumBis: string;
    }>()
    .notNull(),
  caregiverConfirmationAt: timestamp("caregiver_confirmation_at", {
    withTimezone: true,
  }),
  caregiverId: text("caregiver_id"),
  status: elwStatusEnum("status").notNull().default("draft"),
  kimNachrichtId: text("kim_nachricht_id"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
  rejectedAt: timestamp("rejected_at", { withTimezone: true }),
  rejectionCode: varchar("rejection_code", { length: 10 }),
  rejectionReason: text("rejection_reason"),
  dtaPayload: bytea("dta_payload"),
  transmissionCount: integer("transmission_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ElwRecord = typeof elwRecords.$inferSelect;
export type NewElwRecord = typeof elwRecords.$inferInsert;
