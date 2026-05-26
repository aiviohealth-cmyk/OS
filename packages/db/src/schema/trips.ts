import { pgTable, text, date, integer, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { tours } from "./tours.js";
import { vehicles } from "./vehicles.js";

export const trips = pgTable("trips", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  fahrzeugId: text("fahrzeug_id").references(() => vehicles.id, {
    onDelete: "set null",
  }),
  fahrerId: text("fahrer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  datum: date("datum").notNull(),
  kmStart: integer("km_start").notNull(),
  kmEnd: integer("km_end").notNull(),
  startOrt: text("start_ort").notNull(),
  zielOrt: text("ziel_ort").notNull(),
  reisezweck: text("reisezweck").notNull(),
  tourId: text("tour_id").references(() => tours.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Trip = typeof trips.$inferSelect;
export type NewTrip = typeof trips.$inferInsert;
