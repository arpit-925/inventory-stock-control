# Stockroom — Inventory & Stock Control

Stockroom is a complete, publicly accessible SaaS web application for multi-location inventory and stock control. It is built on an append-only double-entry ledger where inventory quantities are dynamically computed from transactions rather than stored as mutable balances.

```
Visitor → Public Homepage (/) → Features & About → Login (/login) or Sign Up (/signup)
        → Authentication & Onboarding → Manager/Staff Workspace (/app/*) → Inventory Workflows
```

## Application Architecture & User Flow

### 1. Public Experience (Accessible without authentication)
- **Public Homepage (`/`):** Professional B2B SaaS landing page with responsive navigation, hero section, trust badges, interactive Stockroom dashboard preview, real implemented features, 3-step workflow, product benefits, and call to action.
- **Features Page (`/features`):** Detailed breakdown of all 9 implemented features and ledger mechanisms.
- **About Page (`/about`):** Engineering philosophy, concurrency controls, double-entry ledger mechanics, and technology stack.
- **Login (`/login`):** Professional authentication interface with show/hide password toggle, email validation, loading states, error handling, and links to registration and home. No demo credentials or secrets are prefilled in the form.
- **Sign Up (`/signup`):** Safe initial Manager bootstrapping. Automatically inspects workspace initialization status:
  - **Fresh Deployment:** Enables the primary Manager to register full name, email, and strong password (min 12 characters).
  - **Existing Workspace:** Automatically blocks public registration. Visitors are cleanly informed that staff accounts must be created by the Manager inside the workspace.

### 2. First-Time Manager Onboarding (`/app/onboarding`)
After a new Manager completes initial registration on a fresh deployment, they are guided through a 5-step wizard:
1. **Welcome:** Introduction to the Stockroom ledger model and workspace capabilities.
2. **Add First Location:** Set up the primary warehouse/facility with name, code (e.g. `CENTRAL`), address, and description.
3. **Create Categories:** 1-click add recommended categories or create custom categories.
4. **Initial Inventory Item & Ledger Stock:** Add the first catalog item with SKU, category, and unit of measurement. Opening stock is committed strictly as a verified **receipt movement through the ledger** (`POST /api/movements`), guaranteeing zero unbacked balances.
5. **Setup Complete:** Overview of established records with direct button to open the dashboard.
Users can skip optional steps at any time to complete them later.

### 3. Authenticated Application (`/app/*`)
After login, users enter the existing inventory workspace with strict role-based access control:
- `/app/dashboard`: KPI metrics, stock movements chart, category mix, stock by location, low-stock warnings, recent ledger activity, and action shortcuts.
- `/app/inventory`: Catalog browsing, search by SKU/name, location filters, category filters, low-stock filter, archive/restore.
- `/app/inventory/:id`: Item details with per-location stock breakdown and permanent chronological audit timeline.
- `/app/categories` (Manager only): Master category management with item protection.
- `/app/locations`: Facility management and active/inactive status toggles.
- `/app/movements`: Ledger-backed receipts, issues, atomic transfers, and reasoned adjustments with review preview and availability checks.
- `/app/alerts`: Low-stock alert monitoring, dismissals, and automatic re-arming upon replenishment.
- `/app/import-export` (Manager only): Bulk item CSV import with row-by-row error reporting, and one-click stock CSV export.
- `/app/staff` (Manager only): Staff account provisioning and location-based assignment controls.
- `/app/settings`: Account overview, security guidelines, and workspace details.

## Role & Permission Model

| Capability | Inventory Manager | Warehouse Staff |
|---|---|---|
| Master Catalog (Create / Edit / Archive) | Yes | Read-only |
| Category Management | Yes | Read-only |
| Location Management | Yes | Read-only |
| Staff Management & Assignment | Yes | No access |
| Receipts & Issues | Yes | Yes (Assigned locations only) |
| Transfers | Yes | Yes (Assigned to both locations) |
| Adjustments | Yes (Reason required) | No |
| Low-Stock Alerts | All locations | Assigned locations only |
| Dashboard & Analytics | Global | Scoped to assigned locations |

## Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/inventory_stock_control?replicaSet=rs0
JWT_SECRET=your-random-32-plus-character-secret-key-here
JWT_EXPIRES_IN=1d
SEED_MANAGER_PASSWORD=choose-a-strong-manager-password
SEED_STAFF_PASSWORD=choose-a-strong-staff-password
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/inventory_stock_control?replicaSet=rs0
```

### Frontend (`frontend/.env`)
Create `frontend/.env` if connecting to a non-default API endpoint:

```env
VITE_API_URL=http://localhost:5000/api
```

## Local Development Setup

Requirements:
- Node.js 20.19+ and npm
- MongoDB configured as a replica set (required for multi-document ledger transactions). For local MongoDB, run `mongod --replSet rs0` and run `rs.initiate()` once in `mongosh`.

### 1. Backend Setup
```sh
cd backend
npm install
npm run seed     # Seeds demo accounts, categories, locations, items, and movements
npm run dev      # Starts Express API at http://localhost:5000
```

### 2. Frontend Setup
```sh
cd frontend
npm install
npm run dev      # Starts Vite dev server at http://localhost:5173
```

Open `http://localhost:5173` in your browser. You will see the public homepage.

## How Demo Login Works

For evaluators and local testing, running `npm run seed` creates:
- **Manager Account:** `manager@stockroom.demo` (uses `SEED_MANAGER_PASSWORD`)
- **Staff 1 Account:** `staff.one@stockroom.demo` (uses `SEED_STAFF_PASSWORD`, assigned to Central & North)
- **Staff 2 Account:** `staff.two@stockroom.demo` (uses `SEED_STAFF_PASSWORD`, assigned to South)

No passwords are ever hardcoded in frontend source bundles.

## How Staff Accounts Are Created

1. An authenticated Manager navigates to `/app/staff`.
2. The Manager inputs the Staff member's name, email, and secure password (minimum 12 characters).
3. The Manager selects the permitted physical locations for that Staff member.
4. The Staff member can now log in at `/login` and operate strictly within their assigned locations.

## Testing & Verification

```sh
# Backend tests (Unit, Schema, Auth, Setup, Rate Limiting, Readiness)
cd backend
npm test

# Backend Integration tests (Replica set ledger transactions, atomic transfers, audit timeline)
npm run test:integration

# Frontend production build
cd ../frontend
npm run build
```

All 17 backend test suites and both integration test suites pass against a MongoDB replica set. The frontend Vite production build succeeds with clean code-splitting chunks and zero bundling errors.

## Production Deployment Guide

1. **Database:** Deploy a MongoDB Atlas cluster (M0 or higher). Replica set is automatically enabled. Obtain the SRV connection string.
2. **Backend (Render / Railway / Container):**
   - Environment: `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), `CLIENT_URL` (the frontend public URL), `PORT`.
   - Build Command: `npm install`
   - Start Command: `npm start`
3. **Frontend (Vercel / Cloudflare Pages / Netlify):**
   - Environment: `VITE_API_URL=https://your-api-domain.com/api`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Single Page App Rewrites: Provided in `frontend/vercel.json` rewriting all routes to `/index.html`.
