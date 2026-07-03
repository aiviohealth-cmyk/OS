import { pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { holdings } from "./holdings.js";
import { users } from "./users.js";

export const userHoldingMemberships = pgTable(
  "user_holding_memberships",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    holdingId: text("holding_id")
      .notNull()
      .references(() => holdings.id, { onDelete: "cascade" }),
    roles: text("roles").array().notNull().default(["holding_viewer"]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    uniqueUserHolding: unique().on(table.userId, table.holdingId),
  })
);

export type UserHoldingMembership = typeof userHoldingMemberships.$inferSelect;
export type NewUserHoldingMembership = typeof userHoldingMemberships.$inferInsert;
