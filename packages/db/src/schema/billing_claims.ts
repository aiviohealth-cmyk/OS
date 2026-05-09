import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const billingClaims = pgTable('billing_claims', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull(),
  subTenantId: uuid('sub_tenant_id').references(() => subTenants.id),
  claimNumber: varchar('claim_number', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().$onUpdate(() => new Date()),
});