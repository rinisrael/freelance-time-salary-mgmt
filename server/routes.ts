import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertCompanySchema, insertTimeEntrySchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication first
  await setupAuth(app);
  registerAuthRoutes(app);

  // Helper to get user ID from request
  const getUserId = (req: any): string => req.user?.claims?.sub || req.user?.id || req.user?.userId;

  // Companies routes
  app.get("/api/companies", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const companies = await storage.getCompanies(userId);
      res.json(companies);
    } catch (error) {
      console.error("Error fetching companies:", error);
      res.status(500).json({ message: "Failed to fetch companies" });
    }
  });

  app.get("/api/companies/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const company = await storage.getCompany(req.params.id, userId);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error fetching company:", error);
      res.status(500).json({ message: "Failed to fetch company" });
    }
  });

  app.post("/api/companies", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const result = insertCompanySchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: fromZodError(result.error).toString() });
      }
      const company = await storage.createCompany(userId, result.data);
      res.status(201).json(company);
    } catch (error) {
      console.error("Error creating company:", error);
      res.status(500).json({ message: "Failed to create company" });
    }
  });

  app.patch("/api/companies/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const result = insertCompanySchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: fromZodError(result.error).toString() });
      }
      const company = await storage.updateCompany(req.params.id, userId, result.data);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error updating company:", error);
      res.status(500).json({ message: "Failed to update company" });
    }
  });

  app.delete("/api/companies/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const company = await storage.archiveCompany(req.params.id, userId);
      if (!company) {
        return res.status(404).json({ message: "Company not found" });
      }
      res.json(company);
    } catch (error) {
      console.error("Error archiving company:", error);
      res.status(500).json({ message: "Failed to archive company" });
    }
  });

  // Time Entries routes
  app.get("/api/time-entries", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const companyId = req.query.companyId as string | undefined;
      const entries = await storage.getTimeEntries(userId, companyId);
      res.json(entries);
    } catch (error) {
      console.error("Error fetching time entries:", error);
      res.status(500).json({ message: "Failed to fetch time entries" });
    }
  });

  app.get("/api/time-entries/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const entry = await storage.getTimeEntry(req.params.id, userId);
      if (!entry) {
        return res.status(404).json({ message: "Time entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error fetching time entry:", error);
      res.status(500).json({ message: "Failed to fetch time entry" });
    }
  });

  app.post("/api/time-entries", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const result = insertTimeEntrySchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: fromZodError(result.error).toString() });
      }
      const entry = await storage.createTimeEntry(userId, result.data);
      res.status(201).json(entry);
    } catch (error) {
      console.error("Error creating time entry:", error);
      res.status(500).json({ message: "Failed to create time entry" });
    }
  });

  app.patch("/api/time-entries/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const result = insertTimeEntrySchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: fromZodError(result.error).toString() });
      }
      const entry = await storage.updateTimeEntry(req.params.id, userId, result.data);
      if (!entry) {
        return res.status(404).json({ message: "Time entry not found" });
      }
      res.json(entry);
    } catch (error) {
      console.error("Error updating time entry:", error);
      res.status(500).json({ message: "Failed to update time entry" });
    }
  });

  app.delete("/api/time-entries/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const deleted = await storage.deleteTimeEntry(req.params.id, userId);
      if (!deleted) {
        return res.status(404).json({ message: "Time entry not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting time entry:", error);
      res.status(500).json({ message: "Failed to delete time entry" });
    }
  });

  app.post("/api/companies/:id/recalculate-rates", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const { fromDate, baseRate, overtimeRate, holidayRegularRate, holidaySpecialRate, holidayRegularOvertimeRate, holidaySpecialOvertimeRate } = req.body;
      
      if (!fromDate) {
        return res.status(400).json({ message: "fromDate is required" });
      }

      const updatedCount = await storage.recalculateRatesFromDate(
        req.params.id,
        userId,
        fromDate,
        { baseRate, overtimeRate, holidayRegularRate, holidaySpecialRate, holidayRegularOvertimeRate, holidaySpecialOvertimeRate }
      );

      res.json({ message: `Updated ${updatedCount} entries`, updatedCount });
    } catch (error) {
      console.error("Error recalculating rates:", error);
      res.status(500).json({ message: "Failed to recalculate rates" });
    }
  });

  return httpServer;
}
