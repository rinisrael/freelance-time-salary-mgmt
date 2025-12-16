# FreelanceTime - Salary & Time Tracking Application

## Overview

FreelanceTime is a full-stack web application for freelancers to manage timesheets, track working hours across multiple companies, calculate salary with automatic overtime handling, and generate invoices. The application supports multi-company configurations with customizable pay rates, overtime multipliers, holiday rates, and leave credit tracking.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers
- **Charts**: Recharts for dashboard visualizations

The frontend follows a component-based architecture with:
- `/client/src/pages/` - Page-level components (landing, dashboard, company, settings)
- `/client/src/components/` - Reusable UI components including sidebar, forms, and dialogs
- `/client/src/hooks/` - Custom React hooks for data fetching (companies, time entries, auth)
- `/client/src/lib/` - Utility functions and API client

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **Build Tool**: esbuild for server bundling, Vite for client
- **API Design**: RESTful JSON API under `/api/` prefix

The server structure includes:
- `/server/index.ts` - Express app setup and middleware
- `/server/routes.ts` - API route definitions for companies and time entries
- `/server/storage.ts` - Database storage layer implementing IStorage interface
- `/server/db.ts` - Drizzle ORM database connection

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- **Schema Location**: `/shared/schema.ts` - Shared between frontend and backend
- **Session Store**: PostgreSQL-backed sessions via connect-pg-simple

Key tables:
- `users` - User accounts (managed by Replit Auth)
- `sessions` - Authentication sessions
- `companies` - Client companies with pay rate configurations (includes rateEffectiveDate for tracking rate change dates)
- `time_entries` - Individual time tracking records

### Rate Effective Date Feature
When editing a company, users can set a Rate Effective Date and click "Recalculate Rates" to update all time entries from that date forward with the current rate settings. This is useful when:
- A freelancer gets a raise and needs to update historical entries
- Payment frequency changes and entries need recalculation

The recalculation converts the entered rate to hourly (based on payment frequency) and applies the appropriate multipliers for each entry type (regular, overtime, holiday, etc.).

### Deductions Feature
Companies can enable Philippine government deductions including:
- HDMF (Pag-IBIG) - Fixed amount
- SSS - Fixed amount
- SSS WISP - Fixed amount
- PhilHealth - Fixed amount
- Retirement - Fixed amount
- Withholding Tax (BIR) - Auto-calculated based on 2023 TRAIN Law tax brackets

The withholding tax is calculated using the BIR progressive tax table:
- ₱0 - ₱20,833: 0%
- ₱20,833.01 - ₱33,333: 20% of excess over ₱20,833
- ₱33,333.01 - ₱66,666: ₱2,500 + 25% of excess over ₱33,333
- ₱66,666.01 - ₱166,666: ₱10,833 + 30% of excess over ₱66,666
- ₱166,666.01 - ₱666,666: ₱40,833 + 32% of excess over ₱166,666
- Over ₱666,666: ₱200,833 + 35% of excess over ₱666,666

### 13th/14th Month Bonus Feature
Companies can enable 13th and 14th month pay bonuses. The bonus is calculated as annual basic salary / 12 (regular hours only, excluding overtime).

Bonus override settings:
- **Employment Start Date**: If set, the system calculates months worked and prorates the bonus accordingly
- **Monthly Salary Override**: Allows manual entry of expected monthly salary for bonus calculation when time entries are incomplete

### PDF Invoice Preview Feature
The invoice generator includes a PDF preview dialog that allows users to:
- Preview the invoice before downloading
- Print or download as PDF using the browser's print functionality
- Customize which fields appear in the PDF output

PDF settings are stored per-company in the `pdfSettings` JSON field and include:
- Header information toggles (Invoice Period, Pay Date)
- Summary field toggles (Total Hours, Total Pay)
- Table column toggles (Dates, Regular Hours, Overtime, Holiday hours by type)

The PDF aggregates time entries by date and shows hours breakdown by entry type based on the selected column settings.

### Authentication
- **Provider**: Replit Auth (OpenID Connect)
- **Session Management**: Express sessions with PostgreSQL store
- **Implementation**: Passport.js with openid-client strategy
- Located in `/server/replit_integrations/auth/`

The auth flow uses Replit's OIDC provider for social login (Google, GitHub, Apple) and email/password authentication.

### Shared Code
- `/shared/schema.ts` - Drizzle schema definitions and Zod validation schemas
- `/shared/models/auth.ts` - User and session table definitions
- Types are automatically inferred from Drizzle schemas using `drizzle-zod`

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable

### Authentication Services
- **Replit Auth**: OAuth/OIDC identity provider
- Required environment variables:
  - `REPL_ID` - Replit instance identifier
  - `ISSUER_URL` - OIDC issuer (defaults to https://replit.com/oidc)
  - `SESSION_SECRET` - Session encryption key

### Third-Party Libraries
- **Radix UI**: Accessible, unstyled UI primitives
- **Lucide React**: Icon library
- **date-fns**: Date manipulation and formatting
- **Recharts**: Charting library for dashboard analytics
- **Vaul**: Drawer component for mobile navigation

### Build and Development
- **Vite**: Frontend dev server with HMR
- **esbuild**: Production server bundling
- **Drizzle Kit**: Database schema migrations (`npm run db:push`)