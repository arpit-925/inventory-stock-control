# Plan

## How did you break the work into sessions?

I split the project into four focused working sessions over roughly 12 hours:

1. **Session 1 — Data model, auth, and ledger core (~3.5 hrs):** Designed the Mongoose schemas (`User`, `Category`, `Location`, `Item`, `Movement`, `ItemTimeline`, `StaffLocationAssignment`, `AlertState`, `InventoryGuard`), wired up JWT auth with `bcryptjs`, and built the core movement ledger with MongoDB transactions so transfers and negative-stock checks could not race.
2. **Session 2 — Remaining API routes, CSV workflows, and backend tests (~3 hrs):** Added server-side search/filter/pagination on items, dashboard aggregations (category mix, location breakdown, 8-week trends), low-stock alert dismissal/re-arming, CSV import/export with formula-injection protection, and unit/integration tests.
3. **Session 3 — React + Vite frontend and UI polish (~3.5 hrs):** Built the public landing/about/features pages, login and initial manager onboarding flow, and the authenticated workspace (`/app/*`) covering inventory, item timelines, movements, staff location assignments, alerts, CSV import/export, and the Recharts dashboard.
4. **Session 4 — Deployment, mobile debugging, and documentation (~2 hrs):** Configured Render and Vercel, diagnosed and fixed the mobile login CORS/cold-start issue and staff location assignment modal layout, and finalized `README.md`, `SUBMISSION.md`, and `docs/`.

## What order did you build in, and why that order?

I built **backend-first, starting with the ledger and permissions**, before touching most of the UI:

1. **Schemas & ledger rules first:** Everything in Stockroom depends on on-hand stock being derived from immutable movements rather than mutable counters. Getting `Movement`, `InventoryGuard`, and transactions right first meant I never had to retrofit concurrency or auditability later.
2. **Auth, roles, and location assignments next:** Because staff permissions are enforced per location on the server, I implemented `requireAuth`, `requireRole`, and `requireLocationAccess` early so every subsequent route respected those boundaries.
3. **Dashboard, alerts, and CSV on top of the ledger:** Once movements and items were solid, the dashboard aggregations, low-stock alert state machine, and CSV import/export fell into place naturally.
4. **Frontend screens last:** Building the React UI against a working, tested API avoided mocking data or rewriting API contracts halfway through.

## What did you estimate versus what it actually took?

I initially expected the whole assignment to take around **8–9 hours**, and it ended up taking **~12 hours**:

- **Core CRUD & auth:** Estimated ~2 hours; took ~2.5 hours (straightforward).
- **Ledger concurrency & replica-set testing:** Estimated ~1.5 hours; took ~3 hours. Getting `InventoryGuard` retry behavior, atomic transfers, and staff-scoped alert/dashboard aggregations right—plus setting up a replica-set connection for integration tests—took longer than planned.
- **Frontend UI & polish:** Estimated ~3 hours; took ~4 hours, mostly due to the split-screen auth/onboarding flow, responsive tables/modals (especially fixing the staff location assignment modal), and Recharts dashboard layout.
- **Deployment & mobile debugging:** Estimated ~1 hour; took ~2.5 hours after hitting cross-origin CORS configuration issues and Render free-tier cold-start timeouts on mobile.

## What did you cut when you ran short?

- **Automated frontend & end-to-end browser tests:** I relied on backend unit/integration tests (`node --test`) and Vite production builds rather than writing Playwright/Vitest UI test suites.
- **Standalone Transfers and Reports pages:** Kept transfers as a movement type inside `/app/movements` and analytics inside `/app/dashboard` instead of building separate dedicated pages.
- **Stretch features:** Cut supplier/purchase-order management, barcode/scanner SKU lookup, multi-unit conversions, and batch/serial number tracking so the core ledger, role boundaries, and audit timeline stayed solid.
- **Global stylesheet modularization:** Kept most app styles in `frontend/src/styles.css` instead of refactoring into per-component CSS modules.
