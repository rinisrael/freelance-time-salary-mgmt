import React, { createContext, useContext, useState, useEffect } from 'react';
import { addDays, subDays } from 'date-fns';

// Types
export type Frequency = 'weekly' | 'bi-weekly' | 'monthly';

export interface HolidayRates {
  regular: number; // Multiplier, e.g., 1.0
  special: number; // Multiplier, e.g., 1.3
  regularOvertime: number; // Multiplier for overtime on regular holiday
  specialOvertime: number; // Multiplier for overtime on special holiday
}

export interface Company {
  id: string;
  name: string;
  salary: number;
  currency: string;
  frequency: Frequency;
  overtimeRate: number; // Multiplier
  holidayRates: HolidayRates;
  regularHours: number; // Standard daily hours (e.g. 8)
  leaveCredits: { vacation: number; sick: number };
  status: 'active' | 'archived';
  bonuses: { name: string; amount: number }[];
  color: string;
}

export type EntryType = 'regular' | 'overtime' | 'holiday-regular' | 'holiday-special' | 'holiday-regular-overtime' | 'holiday-special-overtime' | 'vacation-leave' | 'sick-leave';

export interface TimeEntry {
  id: string;
  companyId: string;
  date: Date;
  hours: number;
  type: EntryType;
  notes?: string;
}

export interface AppState {
  user: { name: string; email: string; avatar?: string } | null;
  companies: Company[];
  entries: TimeEntry[];
  settings: {
    currency: string;
    theme: 'light' | 'dark';
  };
}

interface AppContextType extends AppState {
  login: (provider: 'google' | 'microsoft') => void;
  logout: () => void;
  addCompany: (company: Omit<Company, 'id'>) => void;
  updateCompany: (id: string, company: Partial<Company>) => void;
  deleteCompany: (id: string) => void;
  addEntry: (entry: Omit<TimeEntry, 'id'>) => void;
  updateEntry: (id: string, entry: Partial<TimeEntry>) => void;
  deleteEntry: (id: string) => void;
  updateSettings: (settings: Partial<AppState['settings']>) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Mock Data
const MOCK_COMPANIES: Company[] = [
  {
    id: '1',
    name: 'Acme Corp',
    salary: 5000,
    currency: 'USD',
    frequency: 'monthly',
    overtimeRate: 1.5,
    holidayRates: { regular: 1.0, special: 1.5, regularOvertime: 1.6, specialOvertime: 2.0 },
    regularHours: 8,
    leaveCredits: { vacation: 10, sick: 10 },
    status: 'active',
    bonuses: [{ name: 'Internet Allowance', amount: 50 }],
    color: 'bg-blue-500',
  },
  {
    id: '2',
    name: 'Globex Inc',
    salary: 80, // Hourly
    currency: 'EUR',
    frequency: 'weekly',
    overtimeRate: 2.0,
    holidayRates: { regular: 1.2, special: 2.0, regularOvertime: 2.5, specialOvertime: 3.0 },
    regularHours: 8,
    leaveCredits: { vacation: 5, sick: 5 },
    status: 'active',
    bonuses: [],
    color: 'bg-emerald-500',
  },
];

const MOCK_ENTRIES: TimeEntry[] = [
  { id: '1', companyId: '1', date: new Date(), hours: 8, type: 'regular', notes: 'Project setup' },
  { id: '2', companyId: '1', date: subDays(new Date(), 1), hours: 8, type: 'regular' },
  { id: '3', companyId: '1', date: subDays(new Date(), 2), hours: 9, type: 'overtime', notes: 'Urgent fix' },
  { id: '4', companyId: '2', date: new Date(), hours: 4, type: 'regular', notes: 'Consultation' },
];

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppState['user']>(null);
  const [companies, setCompanies] = useState<Company[]>(MOCK_COMPANIES);
  const [entries, setEntries] = useState<TimeEntry[]>(MOCK_ENTRIES);
  const [settings, setSettings] = useState<AppState['settings']>({ currency: 'USD', theme: 'light' });

  const login = (provider: 'google' | 'microsoft') => {
    // Mock login
    setUser({
      name: 'Alex Freelancer',
      email: 'alex@example.com',
      avatar: 'https://github.com/shadcn.png',
    });
  };

  const logout = () => setUser(null);

  const addCompany = (company: Omit<Company, 'id'>) => {
    const newCompany = { ...company, id: Math.random().toString(36).substr(2, 9) };
    setCompanies([...companies, newCompany]);
  };

  const updateCompany = (id: string, updates: Partial<Company>) => {
    setCompanies(companies.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const deleteCompany = (id: string) => {
    setCompanies(companies.filter((c) => c.id !== id));
  };

  const addEntry = (entry: Omit<TimeEntry, 'id'>) => {
    const newEntry = { ...entry, id: Math.random().toString(36).substr(2, 9) };
    setEntries([...entries, newEntry]);
  };

  const updateEntry = (id: string, updates: Partial<TimeEntry>) => {
    setEntries(entries.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  };

  const deleteEntry = (id: string) => {
    setEntries(entries.filter((e) => e.id !== id));
  };

  const updateSettings = (updates: Partial<AppState['settings']>) => {
    setSettings({ ...settings, ...updates });
  };

  return (
    <AppContext.Provider
      value={{
        user,
        companies,
        entries,
        settings,
        login,
        logout,
        addCompany,
        updateCompany,
        deleteCompany,
        addEntry,
        updateEntry,
        deleteEntry,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
