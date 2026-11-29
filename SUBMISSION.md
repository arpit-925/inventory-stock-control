# Submission status

This project is **not submission-ready yet**. Core backend flows and production build pass, but browser QA is incomplete and no live deployment exists.

## Links

- **Repository:** https://github.com/arpit-925/inventory-stock-control
- **Live application:** Not deployed

## Verified flows

- Manager/staff login, inactive account denial, role authorization, and location restrictions.
- Ledger-derived stock, issue concurrency, atomic and concurrent transfers, and negative-stock rejection.
- Item creation/edit/archive/restore and immutable timeline creation, field changes, actor, and notes.
- Item CSV partial success and location-scoped stock export.
- Dashboard KPIs, category/location totals, 4/8/12-week movement chart, low-stock rows, recent movements/activity, location filter, and staff scope.
- Production frontend build after dashboard, inventory, detail, and movement workflow redesign.
- Alert dismissal, reset above reorder level, and reappearance below the level.

## Demo accounts

The local seed accounts are `manager@stockroom.demo`, `staff.one@stockroom.demo`, and `staff.two@stockroom.demo`. Their development passwords are configured in ignored `backend/.env`; no passwords or secrets are published here. Configure separate production accounts and secrets before deployment.

## Goal checklist

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Verified flows | Manager/staff login, inactive-user denial, roles, and location checks pass database-backed tests. |
| 2 | Items and categories | Partial | Item create/edit/archive/restore are integration-tested; category CRUD and full filter/sort combinations remain open. |
| 3 | Stock movements | Partial | Receipt, issue, and transfer APIs are verified; valid adjustments and receipt CSV cases need coverage. |
| 4 | Immutable stock ledger | Verified flows | Derived quantities, negative-stock rejection, concurrent issues/transfers, and transfer balances pass replica-set tests. |
| 5 | Staff-location assignments | Verified flows | Server location enforcement and staff-scoped stock visibility pass integration tests; full assignment UI review remains. |
| 6 | Server-side discovery | Partial | Search and pagination are exercised; category/location/low-stock filters and sorting need more coverage. |
| 7 | CSV import/export | Partial | Item CSV partial success and stock export pass; receipt CSV and size boundaries remain open. |
| 8 | Dashboard | Verified API flows | KPI counts, category/location totals, selectable 4/8/12-week buckets, low-stock rows, recent movement/activity data, location filtering, and staff scope pass fixture-backed tests. Rendered UI still needs browser QA. |
| 9 | Immutable item timeline | Verified flows | Creation, name/category/reorder changes, actor, notes, and absent edit/delete APIs are tested. |
| 10 | Low-stock alerts | Verified flows | Dismissal, reset, reappearance, and staff location scope pass integration tests. |

## Verification

- `backend npm test`: 13 pass, 3 opt-in suites skip without connection settings.
- `backend npm run test:integration`: 2 replica-set integration suites pass.
- `backend npm run test:api`: seeded manager/staff API suite passes.
- Backend and frontend `npm audit`: zero vulnerabilities.
- `frontend npm run build`: succeeds with route-level code splitting; dashboard chunk is 438.10 kB uncompressed / 118.54 kB gzip.
- Browser QA: login page loaded, but automation stopped after Edge reported user input. No complete screen, responsive, console, or network QA is claimed.

## Remaining work

Complete desktop/mobile browser QA, cover remaining valid-adjustment/receipt-import/category/filter cases, decide whether separate Reports/Transfers pages and dashboard activity sections are required, then deploy and record actual URLs. Do not add credentials to `.env.example` or commit `.env`.

## Stack and deployment

React 18, Vite 6, Tailwind, React Router 7, Axios, Lucide, Recharts, Node.js, Express 5, Mongoose, MongoDB replica set, JWT, bcryptjs, and Zod. Hosting is not configured. Render, Vercel, and MongoDB Atlas are documented targets only.
