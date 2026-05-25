import { pgEnum } from "drizzle-orm/pg-core";

export const planSourceEnum = pgEnum("plan_source", [
  "sis",
  "hkp_verordnung",
  "pflegevertrag",
  "kostenvoranschlag",
  "manuell",
]);
