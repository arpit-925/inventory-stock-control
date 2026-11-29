# Submission status

Stockroom has been upgraded into a complete, publicly accessible web application with a professional SaaS public experience, safe initial Manager bootstrapping, a guided 5-step onboarding flow, and the full suite of authenticated inventory modules.

## User Experience Flow

```
Visitor → Public Homepage (/) → Features (/features) & About (/about)
        → Login (/login) & Signup (/signup)
        → First-Time Manager Onboarding (/app/onboarding)
        → Authenticated Application Workspace (/app/*)
```

## Implemented Deliverables

### 1. Public Experience
- **Public Homepage (`/`):** SaaS landing page with responsive header navigation, hero section ("Take Control of Your Inventory."), live application dashboard preview, trust badges, the 9 implemented features, 3-step How It Works process, product benefits, CTA section, and public footer.
- **Dedicated Features Page (`/features`):** Complete technical and functional breakdown of all 9 implemented modules.
- **Dedicated About Page (`/about`):** Details the append-only ledger architecture, concurrency guards, role isolation, and light-theme design system.
- **Login Page (`/login`):** Professional form with show/hide password toggle, email validation, password validation, loading state, safe API error messages, evaluator guide disclosure (no secrets hardcoded or exposed in frontend code), and links to sign up and home.
- **Sign Up Page (`/signup`):** Safe initial Manager bootstrapping. Checks workspace initialization status:
  - If fresh deployment: Allows the primary Manager to register (name, email, password min 12 chars).
  - If already initialized: Gracefully blocks public registration, informs visitors, and directs staff to contact their manager.

### 2. Guided Manager Onboarding (`/app/onboarding`)
- **Step 1: Welcome:** Overview of the workspace setup.
- **Step 2: Add Location:** Creates the first facility (`POST /api/locations`).
- **Step 3: Create Categories:** Quick-add or custom category creation (`POST /api/categories`).
- **Step 4: Initial Items & Opening Stock:** Creates the first catalog item (`POST /api/items`) and records opening stock strictly as an immutable receipt movement through the ledger (`POST /api/movements`), guaranteeing zero unbacked balances.
- **Step 5: Setup Complete:** Summary of initialized workspace with one-click navigation to the dashboard.
- Users can skip optional steps and complete them later.

### 3. Authenticated Workspace (`/app/*`)
- `/app/dashboard`: KPI metrics, movement turnover chart, category mix donut, stock by location, low-stock warnings, recent ledger activity, quick actions.
- `/app/inventory` & `/app/inventory/:id`: Location-aware catalog and permanent audit timelines.
- `/app/categories`: Master category management (Manager only).
- `/app/locations`: Physical site management and active/inactive status.
- `/app/movements`: Ledger receipts, issues, atomic transfers, and adjustments.
- `/app/alerts`: Low-stock alert monitoring with dismiss/re-arm logic.
- `/app/import-export`: Bulk CSV item import with line error reports, and stock CSV export (Manager only).
- `/app/staff`: Staff account creation and location scoping (Manager only).
- `/app/settings`: Account overview and security guidelines.

### 4. Backend & Security
- Setup status endpoint (`GET /api/auth/setup-status`) returning initialization state.
- Atomic registration endpoint (`POST /api/auth/register`) with transaction safety against concurrent initialization attempts. Subsequent attempts are rejected with 403 Forbidden.
- Sliding-window rate limiter on `/api/auth/*` returning 429 Too Many Requests when limits are exceeded.
- Server-side role checks and location assignments strictly enforced on all writes.

## Verification & Testing Summary

1. **Backend Tests:**
   - Command: `npm test`
   - Result: 17 passed, 0 failed.
   - Covers: Health check, database gating, rate limiter, initial manager registration, duplicate email rejection, second manager rejection, login auth, inactive accounts, schema constraints, CSV parsing/export sanitization, and role permissions.

2. **Integration Tests:**
   - Command: `npm run test:integration`
   - Result: 2 integration suites passed against a MongoDB replica set (`mongodb://127.0.0.1:27017/inventory_stock_control?replicaSet=rs0`).
   - Covers: Competing concurrent issues, atomic two-phase transfers, timeline events, CSV partial batch success, dashboard aggregations, alerts lifecycle, and staff location boundaries.

3. **Frontend Production Build:**
   - Command: `npm run build`
   - Result: Vite 6 build succeeded in ~10s with zero errors. All route chunks cleanly code-split.

## Demo Accounts (Seeded)

- **Manager:** `manager@stockroom.demo`
- **Staff 1:** `staff.one@stockroom.demo`
- **Staff 2:** `staff.two@stockroom.demo`
- Passwords are configured via `SEED_MANAGER_PASSWORD` and `SEED_STAFF_PASSWORD` in `backend/.env`.
