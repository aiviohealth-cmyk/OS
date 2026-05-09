import {
  pgTable,
  text,
  timestamp,
  date,
  integer,
  boolean,
  jsonb,
  pgEnum,
  unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";

export const tourPlanSnapshotStatusEnum = pgEnum("tour_plan_snapshot_status", [
  "draft",
  "published",
]);

export const tourPlanSnapshots = pgTable(
  "tour_plan_snapshots",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    planDate: date("plan_date").notNull(),
    // Incremented per (tenant, planDate) at the application layer
    versionNumber: integer("version_number").notNull().default(1),
    status: tourPlanSnapshotStatusEnum("status").notNull().default("draft"),
    label: text("label").notNull(),
    snapshotData: jsonb("snapshot_data")
      .$type<Record<string, unknown>>()
      .notNull(),
    autoAssigned: boolean("auto_assigned").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdByStaffId: text("created_by_staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    unique("tour_plan_snapshots_tenant_date_version").on(
      t.tenantId,
      t.planDate,
      t.versionNumber,
    ),
  ],
);

export type TourPlanSnapshot = typeof tourPlanSnapshots.$inferSelect;
export type NewTourPlanSnapshot = typeof tourPlanSnapshots.$inferInsert;
