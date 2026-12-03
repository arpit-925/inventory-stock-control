# Submission

## Links

- **GitHub repository:** https://github.com/arpit-925/inventory-stock-control
- **Live application:** https://inventory-stock-control-nine.vercel.app/
- **Backend API:** https://inventory-stock-control-joog.onrender.com
- **Backend health:** https://inventory-stock-control-joog.onrender.com/api/health

## Demo Login Credentials

Use the following seeded accounts to explore the application.

| Role | Email | Password |
|---|---|---|
| Inventory Manager | `manager@stockroom.demo` | `StockroomManager-2026!` |
| Warehouse Staff | `staff.one@stockroom.demo` | `StockroomStaff-2026!` |
| Warehouse Staff (Second Location Set) | `staff.two@stockroom.demo` | `StockroomStaff-2026!` |

**Note:** The second staff account is assigned to a different set of locations to demonstrate multi-staff access control and location-scoped permissions. These credentials are intended for reviewer access only.

## Notes for the Reviewer

- The backend is hosted on Render's free tier and sleeps when idle, so the first request or login attempt may take 30–50 seconds while the server wakes up.
- The application supports two roles: **Inventory Manager** and **Warehouse Staff**.
- Managers can manage items, categories, locations, reorder levels, and staff location assignments. They can also record and manage stock movements, including adjustments.
- Warehouse Staff can record stock movements only at their assigned locations. Permissions are enforced by the backend, not just the frontend.
- Stock quantities are calculated dynamically from the movement ledger rather than stored as mutable balances.
- Stock-changing operations use MongoDB transactions to maintain consistency. Transfers update both source and destination locations atomically.
- Seeded demo data is included so the main workflows can be explored immediately after signing in.
- Items support optional barcodes. Users can search by barcode or SKU and select items directly while recording stock movements. A USB barcode scanner operating as a keyboard input device can be used for faster entry.

## Verification Status and Limitations

The published demo accounts and read-only manager/staff API workflows were verified against the live service during the latest audit.

A separate read-only MongoDB topology handshake confirmed that the production endpoint reports replica-set membership and logical-session support.

The backend test suite was executed against the isolated `TEST_MONGODB_URI` database (`inventory_test`):

- **25 tests passed**
- **0 tests failed**
- **1 test skipped**

The skipped API integration test requires a separately running API server and its corresponding test environment variables.

Database-backed workflow tests covered:

- Stock ledger calculations and movement history.
- MongoDB transaction behavior and atomic transfers.
- Rollback behavior and insufficient-stock prevention.
- Concurrent stock issues and transfers.
- Staff location permissions and access restrictions.
- Barcode and SKU lookup.
- Barcode normalization, duplicate prevention, and archived-item lookup restrictions.

The frontend production build completed successfully, and `git diff --check` reported no whitespace errors.

**Testing limitations:**

- Manual browser testing across different browsers has not yet been completed.
- Physical USB barcode scanner testing has not yet been completed.
- Production database write operations were not used for testing.
- The production topology handshake confirms replica-set and session capability, but does not independently verify production transaction workflows.

## Technology Stack

| Layer | Technologies | Purpose |
|---|---|---|
| Frontend | React 18, Vite 6, React Router 7, Axios, Recharts, Lucide React, Tailwind CSS | SPA development, routing, API communication, responsive UI, and dashboard visualizations. |
| Backend | Node.js, Express 5, Mongoose 9, JWT, bcryptjs, Zod, Helmet, CORS | REST API, authentication, validation, password hashing, and role/location-based authorization. |
| Database | MongoDB Atlas | Persistent data storage, aggregation, indexing, and transactional stock operations. |
| Hosting | Vercel, Render, MongoDB Atlas | Frontend hosting, backend deployment, and managed database hosting. |

## Goal Checklist

| # | Goal | Status | Implementation Details |
|---|---|---|---|
| 1 | Accounts and roles | Implemented and tested | Manager and Staff roles, JWT authentication, bcrypt password hashing, role middleware, and protection against multiple initial manager registrations. |
| 2 | Items and categories | Implemented and tested | Item/category CRUD, archive and restore functionality, reorder levels, optional barcode field, and item timeline events. |
| 3 | Stock movements | Implemented and tested | Receipt, issue, transfer, and reasoned adjustment workflows with movement history. Barcode/SKU lookup is available during movement entry. |
| 4 | Stock ledger | Implemented and tested | Stock is derived from movement records. MongoDB transaction tests cover atomic transfers, rollback, concurrent issues, and concurrent transfers. |
| 5 | Staff location assignments | Implemented and tested | Manager-managed many-to-many staff/location assignments with backend authorization checks. Transfers require access to both locations. |
| 6 | Finding items | Implemented and tested | Server-side search, category/location/archive/reorder filters, sorting, and pagination. Search supports item name, SKU, and barcode. |
| 7 | Bulk import and export | Implemented; automated verification | Row-level item and receipt CSV imports and ledger-derived stock export. CSV unit tests pass; manual import/export browser testing remains pending. |
| 8 | Dashboard | Implemented; automated verification | Dashboard metrics, category/location breakdowns, and movement charts are calculated from database records. Low-stock reporting uses global total stock. |
| 9 | Immutable history | Implemented and tested | Item creation and editable-field changes are recorded in the timeline. Mongoose mutation hooks prevent timeline event rewrites. |
| 10 | Low-stock alerts | Implemented; automated verification | Alert dismissal and re-arming logic is implemented. Dashboard, alert list, and badge use global low-stock totals. |
| Optional | Barcode-friendly SKU lookup | Implemented and tested | Optional unique barcode field, exact barcode/SKU lookup API, inventory search support, and barcode/SKU selection in the movement form. |

## Development Time

Approximately **12 hours** across planning, implementation, debugging, and testing.

## What Would You Do Next, With Another 12 Hours?

1. Add automated frontend component and end-to-end tests using Playwright, covering login, role boundaries, inventory management, and stock movement workflows on desktop and mobile.
2. Complete manual browser testing across Chrome and Edge, including barcode/SKU lookup and physical USB barcode scanner testing.
3. Add more edge-case tests for invalid CSV import rows and permission checks across multiple locations.
4. Improve the CSV import experience with downloadable templates and a dry-run preview before committing rows.
5. Improve deployment reliability by reducing cold-start delays and adding better monitoring.

## What Are You Least Happy With in This Codebase, and Why?

1. **Frontend and end-to-end test coverage:** Backend unit and integration tests cover important workflows, but automated frontend and E2E tests are not yet available. UI regressions still need manual verification.
2. **Large global stylesheet:** Most application styles live in a single `frontend/src/styles.css` file rather than modular component styles, which makes CSS maintenance harder as pages grow.
3. **Cold-start dependency on free hosting:** Render's free tier spin-down introduces noticeable latency on the first request after inactivity, even with background health warm-up on the login page.