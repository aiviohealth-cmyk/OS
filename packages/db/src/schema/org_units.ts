import {
  pgTable,
  uuid,
  text,
  varchar,
  integer,
  timestamptz,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const orgUnits = pgTable("org_units", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  kind: text("kind").notNull(),
  refId: text("ref_id").notNull(),
  displayName: varchar("display_name", { length: 255 }).notNull(),
  createdAt: timestamptz("created_at").notNull().defaultNow(),
  updatedAt: timestamptz("updated_at").notNull().defaultNow(),
});

export const orgUnitClosure = pgTable(
  "org_unit_closure",
  {
    ancestorId: uuid("ancestor_id")
      .notNull()
      .references(() => orgUnits.id, { onDelete: "cascade" }),
    descendantId: uuid("descendant_id")
      .notNull()
      .references(() => orgUnits.id, { onDelete: "cascade" }),
    depth: integer("depth").notNull().check(sql`${depth} >= 0`),
  },
  (table) => [
    primaryKey({ columns: [table.ancestorId, table.descendantId] }),
    index("idx_org_unit_closure_ancestor").on(table.ancestorId),
    index("idx_org_unit_closure_descendant").on(table.descendantId),
  ]
);

export type OrgUnit = typeof orgUnits.$inferSelect;
export type NewOrgUnit = typeof orgUnits.$inferInsert;
export type OrgUnitClosure = typeof orgUnitClosure.$inferSelect;
export type NewOrgUnitClosure = typeof orgUnitClosure.$inferInsert;
