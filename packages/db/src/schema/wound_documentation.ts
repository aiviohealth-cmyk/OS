import {
  pgTable,
  text,
  timestamp,
  date,
  integer,
  varchar,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";

export const woundDocumentation = pgTable("wound_documentation", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  woundLocation: text("wound_location").notNull(),
  woundType: text("wound_type").notNull(),
  assessmentDate: date("assessment_date").notNull(),
  lengthMm: integer("length_mm"),
  widthMm: integer("width_mm"),
  depthMm: integer("depth_mm"),
  woundStage: text("wound_stage"),
  exudateType: text("exudate_type"),
  exudateAmount: text("exudate_amount"),
  surroundingTissue: text("surrounding_tissue"),
  treatmentUsed: text("treatment_used"),
  dressingType: text("dressing_type"),
  photoStorageKey: text("photo_storage_key"),
  notes: text("notes"),
  createdBy: text("created_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  reviewedBy: text("reviewed_by").references(() => staff.id, {
    onDelete: "set null",
  }),
  clientId: varchar("client_id", { length: 36 }).unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type WoundDocumentation = typeof woundDocumentation.$inferSelect;
export type NewWoundDocumentation = typeof woundDocumentation.$inferInsert;
