# Decisions

A log of the real technical choices that shaped Stockroom—where another option existed and we picked one deliberately.

## Decision 1: Derive stock from an append-only movement ledger

- **Chose:** Store every receipt, issue, transfer, and adjustment as an immutable `Movement` document and compute on-hand quantities by aggregating the ledger.
- **Rejected:** Storing a mutable `quantity` field on `Item` or maintaining a separate `stockByLocation` balance cache as the source of truth.
- **Why:** If you edit a balance directly, it is too easy for numbers to drift or lose context when something looks off. An append-only ledger means every single unit on a shelf can be traced back to who moved it, when, and why. The trade-off is heavier MongoDB aggregation on reads, which is manageable at this scale and can be indexed or cached later if needed.

## Decision 2: Record transfers as one movement with two endpoints

- **Chose:** Represent a stock transfer as a single `Movement` document containing `sourceLocation`, `destinationLocation`, and `quantity`, wrapped in a MongoDB transaction.
- **Rejected:** Writing two separate documents (an `issue` at the source and a `receipt` at the destination).
- **Why:** Two separate writes create a window where stock can leave one warehouse and never arrive at the other if a request fails midway. Storing one transfer event inside a transaction guarantees the source stock check and the transfer commit together—no half-transfers.

## Decision 3: Serialize concurrent stock changes with a per-item `InventoryGuard`

- **Chose:** Maintain a lightweight `InventoryGuard` document per item and increment its version inside every stock-changing transaction.
- **Rejected:** In-memory JavaScript locks (which break across multiple server instances) or using mutable stock balance documents as lock targets.
- **Why:** Without a write lock on the item, two simultaneous requests could both read 10 units available and both issue 8, leaving `-6` in stock. Incrementing the item's guard document forces conflicting transactions on the same item to collide and retry cleanly in MongoDB, while different items never block each other.

## Decision 4: Keep staff-location assignments in a dedicated join collection

- **Chose:** Model the many-to-many relationship between staff and locations in `StaffLocationAssignment` with a unique `(staff, location)` compound index.
- **Rejected:** Storing an array of `locationIds` on the `User` document or `staffIds` on `Location`.
- **Why:** A dedicated collection makes it easy to enforce uniqueness at the database level, query efficiently in both directions (all locations for a staff member, or all staff for a location), and keep `User` documents clean. It adds one extra query or `.populate()`, which is a small price for clean authorization checks.

## Decision 5: Configure CORS with a single `CLIENT_URL` string and short 20s client timeout

- **Chose:** Pass `cors({ origin: env.clientUrl })` with a single exact origin string in `backend/src/app.js` and set Axios `timeout: 20000` in `frontend/src/api.js`.
- **Rejected:** Parsing a list of allowed origins, normalizing trailing slashes, and tuning client timeouts/warm-up for serverless cold starts.
- **Why:** During local development (`http://localhost:5173` talking to `http://localhost:5000`), a single origin string and 20-second timeout felt sufficient and kept config minimal.
- **Later reversed:** Once deployed across Vercel (frontend) and Render (backend), any trailing slash, preview URL, or origin mismatch caused browsers—especially on mobile—to reject preflight `OPTIONS` requests with CORS errors (surfacing as `"Network Error"` in Axios), and Render free-tier cold starts exceeded 20 seconds. We updated `env.js` and `app.js` to accept comma-separated, trailing-slash-normalized origins with explicit `OPTIONS` preflight handling and `crossOriginResourcePolicy: 'cross-origin'`, raised the Axios timeout to `45000` ms, and added a non-blocking `/api/health` warm-up ping on `/login`.

## Decision 6: Follow `@vitejs/plugin-react: latest` in the frontend manifest

- **Chose:** Use `@vitejs/plugin-react: latest` alongside Vite 6 in `frontend/package.json`.
- **Rejected:** Pinning `@vitejs/plugin-react` to a specific v4 release upfront.
- **Why:** Using `latest` looked like the quickest way to scaffold the Vite + React setup without hunting for version numbers.
- **Later reversed:** `npm install` failed because `@vitejs/plugin-react` v6 requires Vite 8, while this project runs Vite 6. We pinned `@vitejs/plugin-react` to `^4.3.4`, after which installation and `vite build` succeeded cleanly.

## Decision 7: Use `Authorization: Bearer` tokens in `sessionStorage` instead of cookies

- **Chose:** Return a signed JWT on login/registration, store it in `sessionStorage`, and send it via `Authorization: Bearer <token>` on API calls.
- **Rejected:** `HttpOnly` cookie-based sessions.
- **Why:** Because the frontend is hosted on Vercel and the API on Render (two different domains), cross-site cookies require `SameSite=None; Secure` and are frequently blocked or stripped by iOS Safari ITP and strict mobile browser privacy settings. Bearer headers in `sessionStorage` avoid cross-domain cookie issues completely while keeping the backend stateless.

## Decision 8: Keep low-stock alerts global while scoping location analytics

- **Chose:** Calculate low-stock status from total stock across all locations for both roles, matching the assignment's alert definition and keeping the dashboard metric, alert list, and badge consistent. Staff movement history and location breakdowns remain scoped to assigned locations.
- **Previously chose:** Scope staff low-stock calculations to assigned locations.
- **Why changed:** That made staff dashboard counts disagree with the shared alert list and badge, and did not follow the assignment's global-total definition. The global alert summaries expose item-level stock alert information to staff, which is the trade-off required for consistent low-stock reporting; movement details stay scoped.

## Decision 9: Neutralize spreadsheet formulas in CSV stock exports

- **Chose:** Prefix any exported CSV cell whose first non-whitespace character is `=`, `+`, `-`, or `@` with a leading apostrophe (`'`) before quoting.
- **Rejected:** Exporting raw item names and descriptions as-is.
- **Why:** Item names and notes are user-supplied, and managers open exported CSVs in Excel or Google Sheets. Neutralizing formula prefixes prevents CSV formula injection with minimal visual impact, and it is covered by unit tests in `backend/src/utils/csv.test.js`.
