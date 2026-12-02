# Submission

## Links

- GitHub repository: https://github.com/arpit-925/inventory-stock-control
- Live application:  https://inventory-stock-control-nine.vercel.app/

## Notes for the reviewer

- The backend is hosted on Render's free tier and sleeps when idle, so the first request or login attempt may take 30–50 seconds while the server wakes up.
- The application is built around two roles: **Inventory Manager** and **Warehouse Staff**. Managers manage items, categories, locations, reorder levels, and staff location assignments. Staff can record stock movements only at their assigned locations.
- Stock quantities are calculated dynamically from an append-only movement ledger rather than stored as mutable balances. Transfers run inside MongoDB transactions so both locations stay consistent.
- Seeded demo data is included so the main workflows can be explored immediately after signing in.

## Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Inventory Manager | `manager@stockroom.demo` | `StockroomManager-2026!` |
| Warehouse Staff | `staff.one@stockroom.demo` | `StockroomStaff-2026!` |

> Note: `staff.two@stockroom.demo` is also seeded with `StockroomStaff-2026!` (assigned to a different location set) to demonstrate multi-staff, location-scoped permissions.

## Stack

| Layer | What you used | Why |
| --- | --- | --- |
| Frontend | React 18, Vite 6, React Router 7, Axios, Recharts, Lucide React, Tailwind CSS | Fast SPA development, route-level code splitting, responsive UI, and clean dashboard charts. |
| Backend | Node.js, Express 5, Mongoose 9, JWT, bcryptjs, Zod, Helmet, CORS | Straightforward REST API with schema validation, password hashing, and server-side role/location guards. |
| Database | MongoDB Atlas (Replica Set) | Flexible document modeling plus multi-document ACID transactions for atomic stock transfers. |
| Hosting | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) | Simple Git-based deployments with free-tier hosting for all three layers. |

## Goal checklist

| # | Goal | Status | Notes |
| --- | --- | --- | --- |
| 1 | Accounts and roles | Done | Manager and Staff roles with JWT auth, `bcryptjs` hashing, and server-side role middleware. |
| 2 | Items | Done | Create, edit, archive, and restore items with unique SKUs, categories, units, and reorder levels. |
| 3 | Stock movements | Done | Supports receipts, issues, transfers, and manager-only reasoned adjustments. |
| 4 | Stock ledger | Done | Append-only ledger; on-hand stock is computed from movements, transfers are atomic, and negative stock is blocked. |
| 5 | Location assignment | Done | Managers can assign any staff member to multiple locations (and vice versa); enforced on the server for movements. |
| 6 | Finding items | Done | Server-side search by name/SKU, category/location/archived/low-stock filters, sorting, and pagination. |
| 7 | Bulk import and export | Done | CSV bulk item/receipt import with row-level error reporting and one-click stock position CSV export. |
| 8 | Dashboard | Done | Summary KPIs, low-stock count, weekly movement trends, and stock breakdowns by category and location. |
| 9 | History you cannot rewrite | Done | Immutable per-item timeline tracking creation, field changes, and staff/manager notes. |
| 10 | Low-stock alerts | Done | Tracks items at or below reorder level with manager dismissal and automatic re-arming when stock dips again. |

## How much time did you actually spend?

Approximately 12 hours across planning, implementation, debugging, and testing.

## What would you do next, with another 12 hours?

1. Add automated frontend component and end-to-end tests (e.g. Playwright) covering login, role boundaries, and stock movement flows on both desktop and mobile viewports.
2. Add more edge-case tests for concurrent stock transfers, invalid CSV import rows, and permission checks across multiple locations.
3. Improve CSV import UX with downloadable templates and a dry-run preview before committing rows.
4. Add unit-of-measure conversions and barcode/scanner-friendly SKU lookup.
5. Upgrade or keep the backend warm so cold starts do not delay the first request.

## What are you least happy with in this codebase, and why?

1. **Test coverage on the frontend and edge cases:* Backend unit and integration tests exist, but there are no automated frontend or E2E tests yet, so UI regressions have to be caught manually.
2. **Large global stylesheet:** Most application styles live in a single `frontend/src/styles.css` file rather than modular component styles, which makes CSS maintenance harder as pages grow.
3. **Cold-start dependency on free hosting:** Render's free tier spin-down introduces noticeable latency on the first request after inactivity, even with background health warm-up on the login page.
