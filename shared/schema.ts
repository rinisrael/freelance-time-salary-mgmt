import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { users } from "./models/auth";

export * from "./models/auth";

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }).notNull().default("20.00"),
  rateEffectiveDate: text("rate_effective_date"),
  currency: text("currency").notNull().default("PHP"),
  paymentFrequency: text("payment_frequency").notNull().default("hourly"),
  regularHours: decimal("regular_hours", { precision: 5, scale: 2 }).notNull().default("8.00"),
  overtimeEnabled: boolean("overtime_enabled").notNull().default(false),
  overtimeRate: decimal("overtime_rate", { precision: 5, scale: 2 }).notNull().default("1.25"),
  holidayRegularRate: decimal("holiday_regular_rate", { precision: 5, scale: 2 }).notNull().default("2.00"),
  holidaySpecialRate: decimal("holiday_special_rate", { precision: 5, scale: 2 }).notNull().default("2.60"),
  holidayRegularOvertimeRate: decimal("holiday_regular_overtime_rate", { precision: 5, scale: 2 }).notNull().default("2.60"),
  holidaySpecialOvertimeRate: decimal("holiday_special_overtime_rate", { precision: 5, scale: 2 }).notNull().default("3.38"),
  vacationLeaveCredits: decimal("vacation_leave_credits", { precision: 5, scale: 2 }).notNull().default("0.00"),
  sickLeaveCredits: decimal("sick_leave_credits", { precision: 5, scale: 2 }).notNull().default("0.00"),
  deductionsEnabled: boolean("deductions_enabled").notNull().default(false),
  hdmfEnabled: boolean("hdmf_enabled").notNull().default(false),
  hdmfAmount: decimal("hdmf_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  sssEnabled: boolean("sss_enabled").notNull().default(false),
  sssAmount: decimal("sss_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  sssWispEnabled: boolean("sss_wisp_enabled").notNull().default(false),
  sssWispAmount: decimal("sss_wisp_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  philhealthEnabled: boolean("philhealth_enabled").notNull().default(false),
  philhealthAmount: decimal("philhealth_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  retirementEnabled: boolean("retirement_enabled").notNull().default(false),
  retirementAmount: decimal("retirement_amount", { precision: 10, scale: 2 }).notNull().default("0.00"),
  withholdingTaxEnabled: boolean("withholding_tax_enabled").notNull().default(false),
  thirteenthMonthEnabled: boolean("thirteenth_month_enabled").notNull().default(false),
  fourteenthMonthEnabled: boolean("fourteenth_month_enabled").notNull().default(false),
  bonusPayoutFrequency: text("bonus_payout_frequency").notNull().default("yearly"),
  bonusStartDate: text("bonus_start_date"),
  bonusMonthlyOverride: decimal("bonus_monthly_override", { precision: 10, scale: 2 }),
  bonusMonthlyHours: text("bonus_monthly_hours"),
  workdays: text("workdays"),
  pdfSettings: text("pdf_settings"),
  archived: boolean("archived").notNull().default(false),
});

export const timeEntries = pgTable("time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  hours: decimal("hours", { precision: 5, scale: 2 }).notNull(),
  rate: decimal("rate", { precision: 10, scale: 2 }).notNull(),
  baseHourlyRate: decimal("base_hourly_rate", { precision: 10, scale: 2 }),
  type: text("type").notNull(),
  notes: text("notes"),
});

export const allowances = pgTable("allowances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyId: varchar("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  isTaxable: boolean("is_taxable").notNull().default(false),
});

export const companiesRelations = relations(companies, ({ many, one }) => ({
  timeEntries: many(timeEntries),
  allowances: many(allowances),
  user: one(users, {
    fields: [companies.userId],
    references: [users.id],
  }),
}));

export const allowancesRelations = relations(allowances, ({ one }) => ({
  company: one(companies, {
    fields: [allowances.companyId],
    references: [companies.id],
  }),
}));

export const timeEntriesRelations = relations(timeEntries, ({ one }) => ({
  company: one(companies, {
    fields: [timeEntries.companyId],
    references: [companies.id],
  }),
  user: one(users, {
    fields: [timeEntries.userId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  companies: many(companies),
  timeEntries: many(timeEntries),
}));

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  userId: true,
  archived: true,
});

export const insertTimeEntrySchema = createInsertSchema(timeEntries).omit({
  id: true,
  userId: true,
});

export const insertAllowanceSchema = createInsertSchema(allowances).omit({
  id: true,
});

export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;
export type Allowance = typeof allowances.$inferSelect;
export type InsertAllowance = z.infer<typeof insertAllowanceSchema>;
