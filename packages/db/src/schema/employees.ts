import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const employees = pgTable('employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().$onUpdate(() => new Date()),
});

export const employeeSubTenants = pgTable('employee_sub_tenants', {
  employeeId: uuid('employee_id').notNull(),
  subTenantId: uuid('sub_tenant_id').notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.employeeId, t.subTenantId] }),
