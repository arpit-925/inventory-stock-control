# Development plan and QA audit

## Audit checklist

### Verified complete for the tested flows

- [x] Manager and staff authentication, hashed passwords, JWT validation, inactive-user denial, role enforcement, and location checks.
- [x] Ledger-derived stock, no-negative-stock enforcement, immutable movement events, concurrent issue protection, atomic transfers, and concurrent transfer protection.
- [x] Item creation, field-change/note timeline content and actor, and no timeline/movement update or delete API.
- [x] Item CSV import partial success with valid, duplicate, missing-field, invalid-category, and malformed-number rows; row numbers and field-level reasons; malformed quote rejection.
- [x] Dashboard totals, assigned-location staff low-stock totals, distributions, 4/8/12-week chart quantities, recent low-stock items/movements/activity, selected-location scope, and unauthorized-location rejection using isolated MongoDB fixtures.
- [x] Alert dismissal, reset above reorder level, and reappearance below the level.
- [x] Manager stock CSV export and staff export limited to assigned locations.
- [x] Frontend production build and backend/frontend dependency audits.

### Partially complete

- [ ] Item and category workflows: item create/edit/archive/restore are integration-tested; category CRUD and some inventory filter/sort combinations still need coverage.
- [ ] Stock movements: receipt, issue, and transfer APIs are tested; valid adjustments and receipt CSV partial-success cases remain untested.
- [ ] CSV: item import and stock export are verified; import size boundaries and formula-prefixed source values need more endpoint coverage.
- [ ] Frontend screens exist for the primary routes, but no screen has completed browser-based visual QA in this pass.
- [ ] Responsive layout, modal focus/keyboard behavior, table overflow, browser console, and network failures need direct browser checks.

### Missing or outside current scope

- [ ] No standalone Reports page or separate Transfers page; transfers are a stock-movement type.
- [x] Dashboard includes recent movements, low-stock rows, recent activity, KPI cards, category mix, location stock, filters, and movement shortcuts, sourced from the API.
- [ ] No supplier, purchase-order, or barcode workflows; these remain stretch scope.
- [ ] No public deployment or live URL.
- [ ] The browser helper surfaced user input in Edge and stopped UI automation. Do not claim full browser QA until control is available and every route is visually inspected.

## Security and data-integrity findings

- Fixed staff scope leakage in dashboard low-stock totals and alert lists/counts. These now calculate from stock at assigned locations.
- CSV exports now prefix spreadsheet-formula-leading values; malformed unclosed quoted fields return HTTP 400; row failures include field paths and readable reasons.
- Server-side JWT, account status, role, and location checks remain authoritative. Stock is not stored as a mutable item field. Ledger events and timeline events expose no edit/delete routes.
- `backend/.env` is private and git-ignored. Never add it or its values to a commit or documentation.

## Verification run

- `backend npm test`: 13 pass, 3 opt-in suites skip without connection settings.
- `backend npm run test:integration` with a disposable local replica-set URI: 2 pass (ledger concurrency and complete workflow suite).
- `backend npm run test:api` against the seeded local API: 1 pass (manager/staff reads, login, roles, and location checks).
- Local seed script and both seeded role logins: verified previously; development credentials remain in ignored `.env`.
- `backend npm audit` and `frontend npm audit`: zero vulnerabilities.
- `frontend npm run build`: passes. Dashboard route chunk is 399.86 kB uncompressed / 110.29 kB gzip; route-level lazy loading keeps it out of the initial chunk, so no chart replacement was justified.
- After the Stockroom UI redesign, `frontend npm run build` passes; dashboard route chunk is 438.10 kB / 118.54 kB gzip and remains lazy-loaded.
- After dashboard API changes, `backend npm run test:integration` passes both replica-set suites, including location filtering and access denial.
- Browser: login screen loaded in Edge, but browser automation detected user input before the sign-in flow. No interactive screen, responsive, console, or network QA is claimed.

## Remaining work

1. Resume browser control and inspect manager/staff roles on all routes at desktop and mobile widths; record console/network issues and fix them.
2. Add coverage for valid adjustments, receipt CSV edge cases, category CRUD, and remaining inventory filters.
3. Decide whether standalone Transfers/Reports and dashboard activity sections are required by the original assignment; implement only if required.
4. Deploy only after browser QA, production environment setup, and explicit deployment authorization. Add actual URLs to `SUBMISSION.md` after verification.
5. Review the final diff and create meaningful local commits; never commit `.env`, dependency caches, or build output.
