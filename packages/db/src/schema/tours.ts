import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const tours = pgTable('tours', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull(),
  subTenantId: uuid('sub_tenant_id').references(() => subTenants.id),
  title: varchar('title', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().$onUpdate(() => new Date()),
});