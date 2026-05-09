import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  integer,
  pgEnum,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const emailSequenceStatusEnum = pgEnum("email_sequence_status", [
  "active",
  "paused",
  "completed",
  "unsubscribed",
]);

export const emailSendStatusEnum = pgEnum("email_send_status", [
  "scheduled",
  "sent",
  "suppressed",
  "failed",
]);

// Tracks which users are enrolled in which email sequences.
// One row per (userId, sequenceId) pair. Status governs whether future emails send.
export const emailSequenceEnrollments = pgTable(
  "email_sequence_enrollments",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sequenceId: varchar("sequence_id", { length: 100 }).notNull(),
    status: emailSequenceStatusEnum("status").notNull().default("active"),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  },
  (table) => [
    unique("uq_email_enrollment_user_sequence").on(
      table.userId,
      table.sequenceId,
    ),
    index("email_enrollment_user_idx").on(table.userId),
    index("email_enrollment_sequence_idx").on(table.sequenceId),
    index("email_enrollment_status_idx").on(table.status),
  ],
);

// Tracks individual scheduled email sends within a sequence enrollment.
// One row per scheduled email (day 3, 5, 7) per user.
export const emailSequenceLogs = pgTable(
  "email_sequence_logs",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    enrollmentId: text("enrollment_id")
      .notNull()
      .references(() => emailSequenceEnrollments.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    sequenceId: varchar("sequence_id", { length: 100 }).notNull(),
    emailId: varchar("email_id", { length: 100 }).notNull(),
    sequenceDay: integer("sequence_day").notNull(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    status: emailSendStatusEnum("status").notNull().default("scheduled"),
    retryCount: integer("retry_count").notNull().default(0),
    isTestSend: boolean("is_test_send").notNull().default(false),
    trackingToken: text("tracking_token"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("email_log_enrollment_idx").on(table.enrollmentId),
    index("email_log_user_idx").on(table.userId),
    index("email_log_scheduled_at_idx").on(table.scheduledAt),
    index("email_log_status_idx").on(table.status),
    index("email_log_tracking_token_idx").on(table.trackingToken),
  ],
);

export type EmailSequenceEnrollment =
  typeof emailSequenceEnrollments.$inferSelect;
export type NewEmailSequenceEnrollment =
  typeof emailSequenceEnrollments.$inferInsert;
export type EmailSequenceLog = typeof emailSequenceLogs.$inferSelect;
export type NewEmailSequenceLog = typeof emailSequenceLogs.$inferInsert;
