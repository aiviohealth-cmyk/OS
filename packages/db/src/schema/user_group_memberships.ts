import { pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { tenantGroups } from "./tenant_groups.js";
import { users } from "./users.js";

export const userGroupMemberships = pgTable(
  "user_group_memberships",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    groupId: text("group_id")
      .notNull()
      .references(() => tenantGroups.id, { onDelete: "cascade" }),
    roles: text("roles").array().notNull().default(["group_viewer"]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueUserGroup: unique().on(table.userId, table.groupId),
  }),
);

export type UserGroupMembership = typeof userGroupMemberships.$inferSelect;
export type NewUserGroupMembership = typeof userGroupMemberships.$inferInsert;
