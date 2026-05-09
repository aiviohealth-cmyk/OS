import {
  pgTable,
  text,
  timestamp,
  integer,
  jsonb,
  boolean,
  index,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { tours } from "./tours.js";

// Snapshot of a single visit at version-save time
export type VisitSnapshot = {
  id: string;
  patientId: string;
  staffId: string;
  scheduledAt: string;
  sortOrder: number;
  status: string;
  locationLat: number | null;
  locationLon: number | null;
};

export const tourVersions = pgTable(
  "tour_versions",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    tourId: text("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    comment: text("comment"),
    visitsSnapshot: jsonb("visits_snapshot")
      .$type<VisitSnapshot[]>()
      .notNull()
      .default([]),
    isReleased: boolean("is_released").notNull().default(false),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("tour_versions_tour_idx").on(table.tourId),
    index("tour_versions_tenant_idx").on(table.tenantId, table.createdAt),
  ],
);

export type TourVersion = typeof tourVersions.$inferSelect;
export type NewTourVersion = typeof tourVersions.$inferInsert;
