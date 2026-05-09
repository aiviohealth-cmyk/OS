import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  varchar,
  integer,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const sms = pgTable("sms", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: varchar("tenant_id", { length: 255 })
    .notNull()
    .references(() => tenants.id),
  phoneNumber: text("phone_number").notNull(),
  message: text("message").notNull(),
  status: varchar("status", {
    length: 50,
    enum: ["pending", "sent", "failed", "used"] as const,
  })
    .notNull()
    .default("pending"),
  otpCode: varchar("otp_code", { length: 6 }),
  otpExpiresAt: timestamp("otp_expires_at", { withTimezone: true }),
  attemptCount: integer("attempt_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const smsRelations = relations(sms, ({ one }) => ({
  tenant: one(tenants, {
    fields: [sms.tenantId],
    references: [tenants.id],
  }),
}));

export type Sms = typeof sms.$inferSelect;
export type NewSms = typeof sms.$inferInsert;
