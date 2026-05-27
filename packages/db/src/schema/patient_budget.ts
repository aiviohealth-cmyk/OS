import {
  boolean,
  date,
  index,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { patients } from "./patients.js";

export const patientBudgetConfig = pgTable(
  "patient_budget_config",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    validFrom: date("valid_from").notNull(),
    validUntil: date("valid_until"),
    pflegegrad: smallint("pflegegrad").notNull(),
    sachleistungMonthlyMax: numeric("sachleistung_monthly_max", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0"),
    entlastungsbetragMonthly: numeric("entlastungsbetrag_monthly", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("125.00"),
    verhinderungspflegeAnnual: numeric("verhinderungspflege_annual", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0"),
    pflegegeldMonthly: numeric("pflegegeld_monthly", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("0"),
    sgbVActive: boolean("sgb_v_active").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    patientValidIdx: index("idx_patient_budget_config_patient").on(
      table.patientId,
      table.validFrom
    ),
  })
);

export type BudgetType =
  | "sgb_xi_36"
  | "sgb_xi_45b"
  | "sgb_xi_39"
  | "sgb_xi_37_pflegegeld"
  | "sgb_v"
  | "private";

export const patientBudgetLedger = pgTable(
  "patient_budget_ledger",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id),
    visitId: uuid("visit_id"),
    budgetYear: smallint("budget_year").notNull(),
    budgetMonth: smallint("budget_month").notNull(),
    budgetType: text("budget_type").$type<BudgetType>().notNull(),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    description: text("description"),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    patientMonthIdx: index("idx_budget_ledger_patient_month").on(
      table.patientId,
      table.budgetYear,
      table.budgetMonth
    ),
  })
);

export type PatientBudgetConfig = typeof patientBudgetConfig.$inferSelect;
export type NewPatientBudgetConfig = typeof patientBudgetConfig.$inferInsert;
export type PatientBudgetLedger = typeof patientBudgetLedger.$inferSelect;
export type NewPatientBudgetLedger = typeof patientBudgetLedger.$inferInsert;
