import { pgTable, text, varchar, timestamp, boolean, jsonb, primaryKey } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const subTenants = pgTable("sub_tenants", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id),
  name: varchar("name", { length: 255 }).notNull(),
  address: jsonb("address"),
  contactPerson: varchar("contact_person", { length: 255 }),
  phoneNumber: varchar("phone_number", { length: 20 }),
  email: varchar("email", { length: 255 }),
  isActive: boolean("is_active").notNull().default(true),
  isDraft: boolean("is_draft").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .$onUpdate(() => new Date()),
});

export const employeeSubTenants = pgTable(
  "employee_sub_tenants",
  {
    employeeId: text("employee_id").notNull(),
    subTenantId: text("sub_tenant_id").notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.employeeId, t.subTenantId] }),
  })
);
