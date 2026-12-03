# Submission

## Links

- GitHub repository: https://github.com/arpit-925/inventory-stock-control
- Live application:  https://inventory-stock-control-nine.vercel.app/
- Backend API: https://inventory-stock-control-joog.onrender.com
- Backend health: https://inventory-stock-control-joog.onrender.com/api/health

## Notes for the reviewer

- The backend is hosted on Render's free tier and sleeps when idle, so the first request or login attempt may take 30â€“50 seconds while the server wakes up.
- The application is built around two roles: **Inventory Manager** and **Warehouse Staff**. Managers manage items, categories, locations, reorder levels, and staff location assignments. Staff can record stock movements only at their assigned locations.
- Stock quantities are calculated dynamically from the movement ledger rather than stored as mutable balances. Stock-changing operations require MongoDB transaction support and fail if a transaction cannot run.
- Seeded demo data is included so the main workflows can be explored immediately after signing in.

## Demo credentials

| Role | Email | Password |
| --- | --- | --- |
| Inventory Manager | `manager@stockroom.demo` | Set in the deployment seed environment; not stored in the repository. |
| Warehouse Staff | `staff.one@stockroom.demo` | Set in the deployment seed environment; not stored in the repository. |

## Verification status and limitations

Both published demo accounts and read-only manager/staff API workflows were verified against the live service during the latest audit. A separate read-only MongoDB topology handshake confirmed the production endpoint reports replica-set membership and logical-session support. Backend unit tests and the frontend production build pass. Database-backed API, workflow, ledger, transaction, rollback and concurrency tests were not run because `TEST_MONGODB_URI` is not configured and no local MongoDB/Docker service is available in the audit environment. The production handshake confirms topology capability, not application transaction correctness. Treat the feature checklist below as implementation inventory, not as a claim that every acceptance test passed.

## Stack

| Layer | What you used | Why |
| --- | --- | --- |
| Frontend | React 18, Vite 6, React Router 7, Axios, Recharts, Lucide React, Tailwind CSS | Fast SPA development, route-level code splitting, responsive UI, and clean dashboard charts. |
| Backend | Node.js, Express 5, Mongoose 9, JWT, bcryptjs, Zod, Helmet, CORS | Straightforward REST API with schema validation, password hashing, and server-side role/location guards. |
| Database | MongoDB Atlas | Supports the replica-set transactions required for atomic stock operations; production topology handshake confirmed replica-set and logical-session support. |
| Hosting | Vercel (Frontend), Render (Backend), MongoDB Atlas (Database) | Simple Git-based deployments with free-tier hosting for all three layers. |

## Goal checklist

| # | Goal | Status | Notes |
| --- | --- | --- | --- |
| 1 | Accounts and roles | Partial | JWT, bcrypt hashing, role middleware, and a database unique index for single initial manager registration are implemented. The concurrency integration test requires the isolated replica-set test database. |
| 2 | Items, including barcode and SKU lookup | Done | Item/category CRUD, archive/restore, item timeline events, optional normalized unique barcodes, and barcode/SKU lookup for movement entry are implemented. Unit coverage exists; workflow integration cases require the isolated test database. |
| 3 | Stock movements | Partial | Receipt, issue, transfer, and reasoned adjustment routes are implemented. Movement write workflows were not run against a test database during this audit. |
| 4 | Stock ledger | Partial | Stock derives from movement records; stock operations use MongoDB transactions and fail if unsupported. Production reports replica-set/session support, but rollback and concurrency tests remain unrun. |
| 5 | Location assignment | Partial | Manager-managed many-to-many assignments and backend location checks are implemented. Allowed/denied integration cases were not run in this environment. |
| 6 | Finding items | Partial | Search, filters, sort allowlist, and pagination run through server-side aggregation. Query combinations require database-backed verification. |
| 7 | Bulk import and export | Partial | Row-level item/receipt import and ledger-derived stock export are implemented; CSV unit checks pass. Import integration cases were not run. |
| 8 | Dashboard | Partial | Metrics and charts are calculated from database records; low-stock count uses the global total-stock definition. Fixture-based comparisons require database-backed tests. |
| 9 | History you cannot rewrite | Partial | Creation, all editable item fields, and notes are recorded; Mongoose mutation hooks block event rewrites. Database-backed timeline verification remains pending. |
| 10 | Low-stock alerts | Partial | Dismissal and re-arming logic is implemented; dashboard, alert list, and badge use global low-stock totals. Full lifecycle test requires the isolated test database. |

## Development time

Time was not recorded in tracked project files, so I cannot provide a reliable actual-hours figure.

## What would you do next, with another 12 hours?

1. Add automated frontend component and end-to-end tests (e.g. Playwright) covering login, role boundaries, and stock movement flows on both desktop and mobile viewports.
2. Add more edge-case tests for concurrent stock transfers, invalid CSV import rows, and permission checks across multiple locations.
3. Improve CSV import UX with downloadable templates and a dry-run preview before committing rows.
4. Upgrade or keep the backend warm so cold starts do not delay the first request.
5. Add unit-of-measure conversions, reorder quantity recommendations, cycle counts, supplier management, and batch/serial tracking.

## What are you least happy with in this codebase, and why?

1. **Test coverage on the frontend and edge cases:** Backend unit and integration tests exist, but there are no automated frontend or E2E tests yet, so UI regressions have to be caught manually.
2. **Large global stylesheet:** Most application styles live in a single `frontend/src/styles.css` file rather than modular component styles, which makes CSS maintenance harder as pages grow.
3. **Cold-start dependency on free hosting:** Render's free tier spin-down introduces noticeable latency on the first request after inactivity, even with background health warm-up on the login page.
