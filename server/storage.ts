import { companies, timeEntries, type Company, type InsertCompany, type TimeEntry, type InsertTimeEntry } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte } from "drizzle-orm";

export interface IStorage {
  // Companies
  getCompanies(userId: string): Promise<Company[]>;
  getCompany(id: string, userId: string): Promise<Company | undefined>;
  createCompany(userId: string, company: InsertCompany): Promise<Company>;
  updateCompany(id: string, userId: string, company: Partial<InsertCompany>): Promise<Company | undefined>;
  archiveCompany(id: string, userId: string): Promise<Company | undefined>;

  // Time Entries
  getTimeEntries(userId: string, companyId?: string): Promise<TimeEntry[]>;
  getTimeEntry(id: string, userId: string): Promise<TimeEntry | undefined>;
  createTimeEntry(userId: string, entry: InsertTimeEntry): Promise<TimeEntry>;
  updateTimeEntry(id: string, userId: string, entry: Partial<InsertTimeEntry>): Promise<TimeEntry | undefined>;
  deleteTimeEntry(id: string, userId: string): Promise<boolean>;
  recalculateRatesFromDate(companyId: string, userId: string, fromDate: string, newRates: { baseRate: number; overtimeRate: number; holidayRegularRate: number; holidaySpecialRate: number; holidayRegularOvertimeRate: number; holidaySpecialOvertimeRate: number }): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // Companies
  async getCompanies(userId: string): Promise<Company[]> {
    return await db.select().from(companies).where(eq(companies.userId, userId)).orderBy(companies.name);
  }

  async getCompany(id: string, userId: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(and(eq(companies.id, id), eq(companies.userId, userId)));
    return company || undefined;
  }

  async createCompany(userId: string, company: InsertCompany): Promise<Company> {
    const [newCompany] = await db
      .insert(companies)
      .values({ ...company, userId })
      .returning();
    return newCompany;
  }

  async updateCompany(id: string, userId: string, company: Partial<InsertCompany>): Promise<Company | undefined> {
    const [updated] = await db
      .update(companies)
      .set(company)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();
    return updated || undefined;
  }

  async archiveCompany(id: string, userId: string): Promise<Company | undefined> {
    const [archived] = await db
      .update(companies)
      .set({ archived: true })
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();
    return archived || undefined;
  }

  // Time Entries
  async getTimeEntries(userId: string, companyId?: string): Promise<TimeEntry[]> {
    if (companyId) {
      return await db.select().from(timeEntries)
        .where(and(eq(timeEntries.userId, userId), eq(timeEntries.companyId, companyId)))
        .orderBy(desc(timeEntries.date));
    }
    return await db.select().from(timeEntries)
      .where(eq(timeEntries.userId, userId))
      .orderBy(desc(timeEntries.date));
  }

  async getTimeEntry(id: string, userId: string): Promise<TimeEntry | undefined> {
    const [entry] = await db.select().from(timeEntries).where(and(eq(timeEntries.id, id), eq(timeEntries.userId, userId)));
    return entry || undefined;
  }

  async createTimeEntry(userId: string, entry: InsertTimeEntry): Promise<TimeEntry> {
    const [newEntry] = await db
      .insert(timeEntries)
      .values({ ...entry, userId })
      .returning();
    return newEntry;
  }

  async updateTimeEntry(id: string, userId: string, entry: Partial<InsertTimeEntry>): Promise<TimeEntry | undefined> {
    const [updated] = await db
      .update(timeEntries)
      .set(entry)
      .where(and(eq(timeEntries.id, id), eq(timeEntries.userId, userId)))
      .returning();
    return updated || undefined;
  }

  async deleteTimeEntry(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(timeEntries)
      .where(and(eq(timeEntries.id, id), eq(timeEntries.userId, userId)))
      .returning();
    return result.length > 0;
  }

  async recalculateRatesFromDate(
    companyId: string, 
    userId: string, 
    fromDate: string, 
    newRates: { 
      baseRate: number; 
      overtimeRate: number; 
      holidayRegularRate: number; 
      holidaySpecialRate: number; 
      holidayRegularOvertimeRate: number; 
      holidaySpecialOvertimeRate: number 
    }
  ): Promise<number> {
    const entries = await db.select().from(timeEntries)
      .where(and(
        eq(timeEntries.userId, userId),
        eq(timeEntries.companyId, companyId),
        gte(timeEntries.date, fromDate)
      ));

    let updated = 0;
    for (const entry of entries) {
      let newRate: number;
      switch (entry.type) {
        case 'regular':
          newRate = newRates.baseRate;
          break;
        case 'overtime':
          newRate = newRates.baseRate * newRates.overtimeRate;
          break;
        case 'holiday-regular':
          newRate = newRates.baseRate * newRates.holidayRegularRate;
          break;
        case 'holiday-special':
          newRate = newRates.baseRate * newRates.holidaySpecialRate;
          break;
        case 'holiday-regular-overtime':
          newRate = newRates.baseRate * newRates.holidayRegularOvertimeRate;
          break;
        case 'holiday-special-overtime':
          newRate = newRates.baseRate * newRates.holidaySpecialOvertimeRate;
          break;
        case 'vacation-leave':
        case 'sick-leave':
          newRate = newRates.baseRate;
          break;
        default:
          newRate = newRates.baseRate;
      }

      await db.update(timeEntries)
        .set({ 
          rate: newRate.toFixed(2),
          baseHourlyRate: newRates.baseRate.toFixed(2)
        })
        .where(eq(timeEntries.id, entry.id));
      updated++;
    }

    return updated;
  }
}

export const storage = new DatabaseStorage();
