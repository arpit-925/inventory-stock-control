# Architecture

## What are the moving pieces, and how do they talk to each other?

Stockroom is split into three straightforward layers that communicate over standard JSON/REST and Mongoose:

1. **Browser Client (React + Vite)**
   - A single-page application in `frontend/src/` with lazy-loaded routes (`App.jsx`), an `AuthProvider` context (`auth.jsx`), and a shared Axios client (`api.js`).
   - After login, the client holds the short-lived JWT in `sessionStorage` and attaches it as `Authorization: Bearer <token>` on every API request. If the API returns `401`, an Axios response interceptor clears the token and dispatches `stockroom:unauthorized` so the UI redirects cleanly to `/login`.
   - The client never enforces security on its own—role checks in the UI only hide controls the user isn't allowed to use.

2. **REST API Server (Node.js + Express 5)**
   - Configured in `backend/src/app.js`, it handles `helmet` security headers, multi-origin `cors` (`CLIENT_URL`) with `OPTIONS` preflight support, JSON body parsing, and a database-readiness gate (`/api/health` always responds; all other `/api/*` routes return `503` if MongoDB is disconnected).
   - Requests flow through route handlers (`backend/src/routes/`), auth and permission middleware (`requireAuth`, `requireRole`, `requireLocationAccess`), Zod schema validation, and into `backend/src/services/inventory.js`, where ledger math and transactions live.

3. **Database (MongoDB + Mongoose)**
   - Stores master data (`User`, `Category`, `Location`, `Item`), access mappings (`StaffLocationAssignment`), append-only logs (`Movement`, `ItemTimeline`), and operational state (`AlertState`, `InventoryGuard`).
   - On-hand stock is never stored as a mutable number on `Item`—it is aggregated directly from `Movement` records.

## Where does each piece run?

- **Frontend:** Built into static assets with Vite and hosted on **Vercel**. `frontend/vercel.json` rewrites client-side routes to `/index.html`.
- **Backend:** Runs as a Node.js web service on **Render** (`https://inventory-stock-control-joog.onrender.com`). Render settings are maintained in the service dashboard; this repository has no `render.yaml`. Because Render's free tier sleeps after inactivity, `/login` fires a non-blocking `GET /api/health` request on mount to wake the server while the user types.
- **Database:** Configured through `MONGODB_URI`. A replica-set-capable MongoDB deployment is required for ledger operations that call `withTransaction`; a connected standalone server is not sufficient. Production topology is outside this repository, so source code cannot prove the deployed topology.
- **Local Development:** Vite runs on `http://localhost:5173` (proxying `/api` to `http://localhost:5000`), Express runs on `http://localhost:5000`, and MongoDB runs either on Atlas or a local `rs0` replica set.

## Representative request path: transferring stock end to end

Here is what happens when a warehouse staff member transfers stock from one location to another:

1. **Client submission:** On `/app/movements`, the user picks an item, a source location, a destination location, and a positive quantity, then submits. Axios sends `POST /api/movements` with `Authorization: Bearer <token>`.
2. **Gateway & auth:** Express runs `helmet` and `cors`, confirms MongoDB is connected, and runs `requireAuth`, which verifies the JWT signature and checks that the user still exists and `isActive` is `true`.
3. **Location authorization:** `requireLocationAccess` inspects `sourceLocation` and `destinationLocation`. Managers pass automatically; staff members must have `StaffLocationAssignment` records for **both** locations, or the server rejects the request with `403`.
4. **Validation:** Zod verifies that the IDs are valid, the two locations are different, and the quantity is a positive number.
5. **Transaction & concurrency guard:** `services/inventory.js` confirms the item and both locations are active, ensures the item's `InventoryGuard` row exists, and opens a MongoDB transaction.
6. **Ledger check & commit:** Inside the transaction, it increments the item's `InventoryGuard` version (serializing concurrent writes for that item so two competing requests cannot double-spend the same stock), aggregates the `Movement` ledger at `sourceLocation` to verify sufficient stock, inserts one immutable `transfer` movement, and updates `AlertState` if total stock crossed the reorder level.
7. **Response:** With transaction support available, MongoDB commits the movement and alert update atomically. If the transaction cannot run, the stock operation fails; it does not fall back to a non-atomic write. Express returns `201 Created` after commit, and the frontend refreshes the movement ledger and alert badge.

## Append-only enforcement boundary

Movement and item timeline documents are created by backend operations only. Their Mongoose schemas mark stored event fields immutable and reject Mongoose update, replacement, bulk-write, and delete operations. The API exposes no movement or timeline mutation routes. These are application-level protections: a database principal with direct collection-write access can bypass Mongoose middleware, so database credential and operator access remain part of the trust boundary.

## Stock visibility and low-stock scope

Staff inventory quantities and movement details are restricted to assigned locations. Low-stock classification is calculated from the global ledger total for the item to match the assignment definition; the API returns the classification without exposing the global quantity in staff inventory views. Dashboard low-stock metric/list and the alert navigation count use the same global calculation and active-dismissal state.

## What did we decide *not* to build, and why?

- **Mutable `quantity` fields on `Item`:** Updating a counter on every receipt or issue is simpler at first, but it makes silent drift and race conditions much easier. Deriving stock from an append-only ledger plus a per-item `InventoryGuard` keeps balances auditable and consistent under concurrent requests.
- **Cookie-based authentication:** With the frontend on Vercel and the backend on Render (cross-origin), third-party cookie restrictions on mobile Safari and Firefox add unnecessary fragility. Using `Authorization: Bearer` headers with `sessionStorage` avoids cross-site cookie issues while keeping the API stateless.
- **Suppliers, purchase orders, and barcode scanning:** Left out to keep the scope focused on multi-location stock control, atomic transfers, role/location boundaries, CSV import/export, and audit history.
- **Multi-unit conversions and batch/serial tracking:** Each item uses a single unit of measure so ledger aggregation and CSV imports stay predictable; unit conversions and lot tracking can be added later without changing the core append-only ledger pattern.
