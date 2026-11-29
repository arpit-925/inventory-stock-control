# Stockroom — Inventory & Stock Control

A light-themed, multi-location inventory control application. Inventory quantities are calculated from an append-only movement ledger. Manager and warehouse staff permissions are checked by the API.

## Features in the current implementation

- JWT login with manager and warehouse staff roles.
- Categories, locations, staff assignments, item CRUD, archive/restore, search, filters, sorting, and pagination.
- Ledger-backed receipts, issues, transfers, and reasoned adjustments; transfers are one MongoDB transaction.
- Item movement history and permanent item timeline notes/field changes.
- Low-stock alert dismissal/reset, dashboard metrics, CSV imports with row reports, and stock-by-location CSV export.
- Live dashboard with period/location filters, movement trends, category mix, stock by location, low-stock alerts, recent ledger activity, and receive/issue/transfer shortcuts.
- Inventory and item detail views with location-aware stock, plus movement forms with availability checks and a review step.
- Responsive white/light React interface with compact data tables and consistent SaaS styling.

Core database-backed workflows have been verified against a local MongoDB replica set. The redesigned frontend production build passes; rendered browser QA and public deployment remain open. See `docs/plan.md` for the checklist.

## Stack

- Frontend: React 18, Vite 6, JavaScript, Tailwind CSS, React Router 7, Axios, Lucide, Recharts.
- Backend: Node.js, Express 5, MongoDB, Mongoose, JWT, bcryptjs, Zod.
- Deployment targets: MongoDB Atlas, Render, and Vercel. No live URLs are claimed yet.

## Screenshots

Screenshots will be added after the database-backed screens are verified in a browser.

## Local setup

Requirements: Node.js 20.19+, npm, and MongoDB configured as a replica set. Transaction workflows need a replica set; Atlas is the easiest option. For local MongoDB, start `mongod` with `--replSet rs0`, initiate it once with `mongosh --eval "rs.initiate()"`, and use the replica-set URI below.

1. From the repository root, copy `backend/.env.example` to `backend/.env`, then edit `backend/.env`. Set a private random `JWT_SECRET` of at least 32 characters and manager/staff seed passwords of at least 12 characters. Values in `.env.example` are placeholders; the app loads `.env`, not `.env.example`.

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/inventory_stock_control?replicaSet=rs0
   JWT_SECRET=use-a-long-private-random-value
   SEED_MANAGER_PASSWORD=choose-a-manager-password
   SEED_STAFF_PASSWORD=choose-a-staff-password
   ```

2. Install backend packages and create demo data:

   ```sh
   cd backend
   npm install
   npm run seed
   npm run dev
   ```

   The seed command creates one manager, two staff accounts, three locations, five categories, fifteen items, sample ledger events, assignments, and item creation events. It is safe to rerun and updates the demo users' password hashes from the current seed environment variables. Login emails are `manager@stockroom.demo`, `staff.one@stockroom.demo`, and `staff.two@stockroom.demo`; all use the corresponding manager or staff seed password.

3. Create `frontend/.env` from `frontend/.env.example` if the API is not local on port 5000. Then:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

Vite proxies `/api` to `http://localhost:5000` in development. The server health endpoint is `http://localhost:5000/api/health`; HTTP 503 means MongoDB is not ready. Login also returns 503 when `JWT_SECRET` is missing or shorter than 32 characters.

### CSV imports

Import accepts a CSV file or pasted CSV text, up to 5 MB. Header names are case-insensitive. Item rows use `sku,name,description,unit,category,reorderLevel`; receipt rows use `sku,locationCode,quantity,reference,note`. Rows are processed independently and the response reports the source row number and reason for each failure. Stock export includes one row per active item and location visible to the signed-in user.

## Tests and build

```sh
cd backend
npm test

cd ../frontend
npm run build
```

The regular backend suite covers readiness, server authorization/schema rules, and CSV parsing/escaping. `npm run test:integration` runs against an isolated database name on the supplied replica-set URI and verifies ledger concurrency, transfers, timeline history, CSV partial success, dashboard totals/charts, alert transitions, staff scopes, and edge cases. Use a disposable test URI, never a production database. `npm run test:api` verifies manager/staff login, read workflows, and authorization against a seeded running API when `TEST_API_URL`, `TEST_API_MANAGER_EMAIL`, `TEST_API_MANAGER_PASSWORD`, `TEST_API_STAFF_EMAIL`, and `TEST_API_STAFF_PASSWORD` are set.

## Deployment

- Set `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, and `PORT` in the backend host.
- Set frontend `VITE_API_URL` to the deployed API base ending in `/api`.
- Build the frontend with `npm run build`; `frontend/vercel.json` rewrites app routes to `index.html`.
- Deploy the API with `npm start`. Seed demo data separately using the secured seed environment variables.
- Verify the public health URL and role/movement flows before adding live URLs or credentials to `SUBMISSION.md`.

## Documentation

See [architecture](docs/architecture.md), [schema](docs/schema.md), [plan](docs/plan.md), [decisions](docs/decisions.md), [AI prompt log](docs/ai-prompts.md), and [submission status](SUBMISSION.md).
