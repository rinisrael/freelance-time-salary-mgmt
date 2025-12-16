import type { Company, InsertCompany, TimeEntry, InsertTimeEntry } from "@shared/schema";

const API_BASE = "/api";

async function fetchJSON(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
    credentials: "include",
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status}: ${text || response.statusText}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Companies API
export async function getCompanies(): Promise<Company[]> {
  return fetchJSON(`${API_BASE}/companies`);
}

export async function getCompany(id: string): Promise<Company> {
  return fetchJSON(`${API_BASE}/companies/${id}`);
}

export async function createCompany(company: InsertCompany): Promise<Company> {
  return fetchJSON(`${API_BASE}/companies`, {
    method: "POST",
    body: JSON.stringify(company),
  });
}

export async function updateCompany(id: string, company: Partial<InsertCompany>): Promise<Company> {
  return fetchJSON(`${API_BASE}/companies/${id}`, {
    method: "PATCH",
    body: JSON.stringify(company),
  });
}

export async function deleteCompany(id: string): Promise<Company> {
  return fetchJSON(`${API_BASE}/companies/${id}`, {
    method: "DELETE",
  });
}

// Time Entries API
export async function getTimeEntries(companyId?: string): Promise<TimeEntry[]> {
  const url = companyId ? `${API_BASE}/time-entries?companyId=${companyId}` : `${API_BASE}/time-entries`;
  return fetchJSON(url);
}

export async function getTimeEntry(id: string): Promise<TimeEntry> {
  return fetchJSON(`${API_BASE}/time-entries/${id}`);
}

export async function createTimeEntry(entry: InsertTimeEntry): Promise<TimeEntry> {
  return fetchJSON(`${API_BASE}/time-entries`, {
    method: "POST",
    body: JSON.stringify(entry),
  });
}

export async function updateTimeEntry(id: string, entry: Partial<InsertTimeEntry>): Promise<TimeEntry> {
  return fetchJSON(`${API_BASE}/time-entries/${id}`, {
    method: "PATCH",
    body: JSON.stringify(entry),
  });
}

export async function deleteTimeEntry(id: string): Promise<void> {
  return fetchJSON(`${API_BASE}/time-entries/${id}`, {
    method: "DELETE",
  });
}

export async function recalculateRates(
  companyId: string, 
  fromDate: string, 
  rates: { 
    baseRate: number; 
    overtimeRate: number; 
    holidayRegularRate: number; 
    holidaySpecialRate: number; 
    holidayRegularOvertimeRate: number; 
    holidaySpecialOvertimeRate: number 
  }
): Promise<{ updatedCount: number }> {
  return fetchJSON(`${API_BASE}/companies/${companyId}/recalculate-rates`, {
    method: "POST",
    body: JSON.stringify({ fromDate, ...rates }),
  });
}
