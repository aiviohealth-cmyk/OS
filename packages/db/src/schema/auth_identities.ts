import { pgTable, text, timestamp, uuid, index, unique } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const auth_identities = pgTable(
  "auth_identities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(), // 'google' | 'microsoft' | 'apple' | 'email'
    providerSubject: text("provider_subject").notNull(), // Stable external ID (Google 'sub', Microsoft 'oid', Apple 'sub')
    email: text("email").notNull(), // From provider token, may differ from users.email
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => {
    return {
      // Prevent duplicate provider+subject combinations
      uniqueProviderSubject: unique("auth_identities_provider_subject_unique").on(
        table.provider,
        table.providerSubject
      ),
      // Index for lookups by email
      emailIdx: index("auth_identities_email_idx").on(table.email),
    };
  }
);

export type AuthIdentity = typeof auth_identities.$inferSelect;
export type NewAuthIdentity = typeof auth_identities.$inferInsert;
