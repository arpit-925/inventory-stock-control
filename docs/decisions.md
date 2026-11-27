# Technical decisions

## 1. Keep the existing MERN direction

- **Context:** The repository already described an Express/Mongoose backend and the assignment brief requested JavaScript.
- **Chose:** React/Vite and Express/Mongoose with the dependencies already selected.
- **Rejected:** Replacing the stack with a framework that would require rewriting the starter and learning another runtime.
- **Why:** The existing direction fits the assignment and can represent replica-set transactions, role middleware, and server-side aggregation directly.
- **Trade-off:** The database connection must be supplied locally or through Atlas; no in-memory behavior pretends to be production storage.

## 2. Derive stock from append-only movements

- **Context:** The stock quantity needs to remain explainable and traceable.
- **Chose:** Store receipt, issue, transfer, and adjustment events; aggregate them to calculate stock.
- **Rejected:** An editable quantity on each item or a `stockByLocation` balance as the source of truth.
- **Why:** One immutable event explains every quantity change and makes transfer history reconstructable.
- **Trade-off:** Dashboard and inventory queries are aggregation-heavy; a future cache would need reconciliation against the ledger.

## 3. Store transfers as one event with two endpoints

- **Context:** A transfer must not debit one location without crediting the other.
- **Chose:** One movement row with source, destination, and quantity; its ledger effect is negative at source and positive at destination.
- **Rejected:** Two independently committed issue/receipt records.
- **Why:** The source check and single insertion happen in one MongoDB transaction, avoiding half-transfers.
- **Trade-off:** Queries that display a transfer must understand both endpoints.

## 4. Use a per-item guard version for concurrency

- **Context:** Two requests can otherwise read the same source stock and both issue it.
- **Chose:** Increment one guard document per item in the same transaction as the stock check and movement insert.
- **Rejected:** Process-local locks, which do not coordinate multiple API instances; and mutable balance records as the lock.
- **Why:** The version causes conflicting writers for an item to retry through MongoDB transactions without becoming an inventory quantity.
- **Trade-off:** MongoDB must run as a replica set, and popular items become a serialized write lane.

## 5. Separate staff-location assignments

- **Context:** Staff and locations are many-to-many.
- **Chose:** A join collection with a unique `(staff, location)` compound index.
- **Rejected:** An unvalidated array copied onto users and locations.
- **Why:** The join collection enforces uniqueness and supports either-direction lookup for server authorization.
- **Trade-off:** Reads require an additional query or populate.

## 6. Pin the React plugin after install revealed an incompatibility (reversed)

- **Context:** The first frontend manifest used `@vitejs/plugin-react: latest` with Vite 6.
- **Chose initially:** Follow the latest plugin tag.
- **Rejected initially:** Pinning to a stable plugin release.
- **Why initially:** It looked like the simplest setup choice.
- **Later reversed:** npm reported plugin-react 6 requires Vite 8, while this project uses Vite 6. Pinned plugin-react to `^4.3.4`, then installed successfully and verified the Vite production build.
- **Trade-off:** Pinning avoids an accidental major peer upgrade; dependency upgrades need an intentional compatibility check.

## 7. Upgrade React Router to the patched v7 line

- **Context:** `npm audit` found two moderate advisories affecting the selected v6 range; the available fix required the next major version.
- **Chose:** Upgrade `react-router-dom` to the v7 line while retaining the declarative routing APIs used by this client.
- **Rejected:** Keeping v6 and accepting the advisories, or applying an unreviewed forced dependency change.
- **Why:** The app uses basic `BrowserRouter`, `Routes`, `Route`, and navigation hooks, so the change was small. The current production build passes and `npm audit` now reports zero vulnerabilities. React Router describes the v6-to-v7 upgrade as generally non-breaking when future flags are addressed in its [official upgrade guidance](https://reactrouter.com/home).
- **Trade-off:** Future upgrades still need regression checks even when the current build passes.

## 8. Pin nodemon to the audited version

- **Context:** The backend audit found a moderate `minimatch` advisory through nodemon's development dependency tree.
- **Chose:** Pin nodemon to 3.1.11, the version npm audit identified as a safe resolution for this tree.
- **Rejected:** Leave the dev dependency vulnerable or run a broad forced audit fix without reviewing the selected version.
- **Why:** nodemon is only used for local development, and the pin cleared the advisory without changing runtime dependencies. The advisory lists patched minimatch version 11.0.1 and affected versions in the [GitHub advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249).
- **Trade-off:** Keep nodemon pinned until a later compatible release resolves the transitive dependency cleanly.

## 9. Scope staff low-stock metrics to assigned locations

- **Context:** Manager and staff roles share dashboard and alert endpoints, but staff can only operate at assigned locations.
- **Chose:** Recompute staff low-stock totals after filtering ledger quantities to assigned locations.
- **Rejected:** Returning company-wide alert counts to staff while hiding some location details elsewhere.
- **Why:** A staff dashboard should describe stock that the signed-in user can access. Replica-set workflow tests assert the staff and manager totals differ when appropriate.
- **Trade-off:** The dashboard and alert aggregations do an extra in-memory MongoDB pipeline stage for staff requests.

## 10. Neutralize spreadsheet formulas in CSV exports

- **Context:** Inventory names and other exported fields can be user-supplied and opened in spreadsheet software.
- **Chose:** Prefix cells whose first non-whitespace character is `=`, `+`, `-`, or `@` with an apostrophe before CSV quoting.
- **Rejected:** Export raw values and assume downstream spreadsheet software treats them as text.
- **Why:** This reduces CSV formula-injection risk and is covered by a unit test.
- **Trade-off:** Spreadsheet consumers see the apostrophe as a text marker for those values.
