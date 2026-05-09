<<<<<<< HEAD
import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const tours = pgTable('tours', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull(),
  subTenantId: uuid('sub_tenant_id').references(() => subTenants.id),
  title: varchar('title', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().$onUpdate(() => new Date()),
});
=======
import { pgTable, text, timestamp, date, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";

export const tourStatusEnum = pgEnum("tour_status", [
  "draft",
  "scheduled",
  "in_progress",
  "completed",
]);

export const tours = pgTable("tours", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  status: tourStatusEnum("status").notNull().default("draft"),
  notes: text("notes"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Tour = typeof tours.$inferSelect;
export type NewTour = typeof tours.$inferInsert;
>>>>>>> develop
