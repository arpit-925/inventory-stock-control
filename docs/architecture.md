# Architecture

## Moving pieces

- **React/Vite browser client:** route-based screens call JSON APIs through Axios. A short-lived session token is held in `sessionStorage`; the browser uses it only for presentation and request authentication, never as the security boundary.
- **Express API:** applies Helmet, CORS, request parsing, database-readiness gating, authentication, role/location checks, Zod validation, and service-layer business rules.
- **MongoDB/Mongoose:** stores users, master data, assignments, append-only movements and timeline events, and the alert/concurrency state. Mongoose indexes support uniqueness and common lookups.
- **Deployment target:** Vercel for the static client, Render for the API, and MongoDB Atlas for the replica-set database. These are configuration targets; no live deployment is currently verified.

## Representative action: transfer stock

1. Staff selects an item, source, destination, and positive quantity in the browser.
2. The API validates the JWT against an active user, checks that staff are assigned to both locations, and validates the payload with Zod.
3. The inventory service verifies that the item is active and both locations are active. It ensures the item's guard row exists and starts a MongoDB transaction.
4. In the transaction, it increments the item's guard version, aggregates the ledger at the source location, rejects insufficient stock, inserts one immutable transfer event with source and destination, and synchronizes low-stock state.
5. MongoDB commits the event and alert state together. Later reads derive source and destination stock from this event; no item balance is written.

## Concurrency and history

Each inventory-changing transaction writes the same per-item guard record. Concurrent operations for one item therefore conflict and MongoDB retries transient transaction conflicts. Since the stock check is made inside that transaction and the transfer event is committed once, two competing issues cannot both consume the same available units. The isolated replica-set integration suite verifies competing issues and transfers, plus resulting location quantities.

Movement and item timeline APIs are append-only: there are no update/delete endpoints, and schema fields are immutable. Item create/update and item CSV import write their item and audit event in one transaction so a change cannot commit without its required timeline record. Staff dashboard and alert low-stock calculations use stock from assigned locations; manager views include all locations.

## What is not built or verified yet

Supplier/purchase-order functions and barcode workflows were excluded as stretch features. Local replica-set integration tests now cover the core ledger, timeline, CSV item import/export, dashboard metrics, alerts, and access boundaries. Full CRUD coverage for every master-data screen, CSV receipt import edge cases, visual browser QA, and external hosting remain open. See `docs/plan.md` for the verification checklist.
