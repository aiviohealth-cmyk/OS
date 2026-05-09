import { pgTable, pgEnum, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const signatureDocumentTypeEnum = pgEnum("signature_document_type", [
  "estimate",
  "pflegevertrag",
  "leistungsnachweis",
]);

export const signerRoleEnum = pgEnum("signer_role", [
  "patient",
  "guardian",
  "staff",
  "supervisor",
]);

export const documentSignatures = pgTable("document_signatures", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  documentType: signatureDocumentTypeEnum("document_type").notNull(),
  // Polymorphic FK: references estimate/pflegevertrag/leistungsnachweis.id by documentType
  documentId: text("document_id").notNull(),
  signerName: text("signer_name").notNull(),
  signerRole: signerRoleEnum("signer_role").notNull(),
  signerUserId: text("signer_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  // base64-encoded PNG captured from HTML5 canvas
  signatureData: text("signature_data").notNull(),
  signedAt: timestamp("signed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  ipAddress: varchar("ip_address", { length: 45 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type DocumentSignature = typeof documentSignatures.$inferSelect;
export type NewDocumentSignature = typeof documentSignatures.$inferInsert;
