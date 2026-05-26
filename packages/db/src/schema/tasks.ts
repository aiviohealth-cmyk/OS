import { pgTable, text, timestamp, pgEnum, pgTableCreator } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const taskTypeEnum = pgEnum("task_type", ["reassessment_48h", "hkp_alert", "general"]);

export const taskPriorityEnum = pgEnum("task_priority", ["low", "medium", "high", "urgent"]);

export const taskStatusEnum = pgEnum("task_status", [
  "pending",
  "in_progress",
  "completed",
  "cancelled",
]);

export const tasks = pgTable("tasks", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  type: taskTypeEnum("type").notNull(),
  priority: taskPriorityEnum("priority").notNull().default("medium"),
  status: taskStatusEnum("status").notNull().default("pending"),
  title: text("title").notNull(),
  description: text("description"),
  clientId: text("client_id").references(() => patients.id, {
    onDelete: "cascade",
  }),
  assigneeId: text("assignee_id").references(() => staff.id, {
    onDelete: "set null",
  }),
  dueDate: timestamp("due_date", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  metadata: text("metadata"),
});

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;
