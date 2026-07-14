import { integer, jsonb, pgEnum, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const kimNachrichtRichtungEnum = pgEnum("kim_nachricht_richtung", ["outbound", "inbound"]);

export const kimNachrichtStatusEnum = pgEnum("kim_nachricht_status", [
  "pending", // outbound: queued, inbound: unread
  "sent", // outbound: delivered to gateway
  "delivered", // outbound: confirmed delivered to recipient
  "read", // inbound: read by user
  "failed", // gateway error
]);

// KIM message store — outbox and inbox per tenant
export const tiKimNachrichten = pgTable("ti_kim_nachrichten", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),

  richtung: kimNachrichtRichtungEnum("richtung").notNull(),
  status: kimNachrichtStatusEnum("status").notNull().default("pending"),

  // Addresses
  absenderKim: varchar("absender_kim", { length: 255 }).notNull(),
  empfaengerKim: varchar("empfaenger_kim", { length: 255 }).notNull(),

  // Message content
  betreff: varchar("betreff", { length: 500 }).notNull(),
  nachrichtBody: text("nachricht_body").notNull(),

  // MIME attachments metadata (stored in S3; URLs not in DB)
  anhaenge:
    jsonb("anhaenge").$type<
      Array<{
        dateiname: string;
        mimeType: string;
        groesseBytes: number;
        s3Key: string;
      }>
    >(),

  // Service identifier (Dienstkennung) from X-KIM-Dienstkennung header
  dienstkennung: varchar("dienstkennung", { length: 100 }),

  // Gateway tracking
  gatewayMessageId: varchar("gateway_message_id", { length: 255 }),
  gatewayFehlerCode: varchar("gateway_fehler_code", { length: 50 }),
  gatewayFehlerText: text("gateway_fehler_text"),
  sendeVersucheAnzahl: integer("sende_versuche_anzahl").notNull().default(0),

  // Timestamps
  gesendetAm: timestamp("gesendet_am", { withTimezone: true }),
  empfangenAm: timestamp("empfangen_am", { withTimezone: true }),
  gelesenAm: timestamp("gelesen_am", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TiKimNachricht = typeof tiKimNachrichten.$inferSelect;
export type NewTiKimNachricht = typeof tiKimNachrichten.$inferInsert;
