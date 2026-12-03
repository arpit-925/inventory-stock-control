# Stockroom — Inventory & Stock Control System

A full-stack inventory and stock management application built to help businesses manage products, warehouses, stock movements, staff assignments, and low-stock alerts from a centralized platform.

Stockroom uses an append-only movement-ledger approach: stock quantities are calculated from recorded inventory movements rather than manually edited. This provides a traceable history of stock receipts, issues, transfers, and adjustments across multiple locations.

## Live Application

- Frontend: https://inventory-stock-control-nine.vercel.app/
- Backend API: https://inventory-stock-control-joog.onrender.com
- API Health Check: https://inventory-stock-control-joog.onrender.com/api/health
- GitHub Repository: https://github.com/arpit-925/inventory-stock-control

> Note: The backend runs on Render's free tier and may take 30–50 seconds to wake after a period of inactivity.

## Problem Statement

Businesses managing inventory across multiple warehouses, retail locations, or project sites often rely on spreadsheets and manual updates. This can result in inaccurate stock counts, unrecorded transfers, missing movement history, and delayed identification of low-stock items.

Stockroom addresses these problems by providing:

- Centralized inventory management.
- Role-based access for managers and warehouse staff.
- Location-specific stock tracking.
- An append-only stock movement ledger.
- Inventory history and audit trails.
- Low-stock monitoring and alerts.
- CSV-based bulk import and stock export.

## Technology Stack

## Frontend
- React 18
- Vite 6
- React Router 7
- Axios
- Lucide React & Recharts
- Tailwind CSS

### Backend
- Node.js 
- Express.js 5
- REST API


### Database
- MongoDB Atlas 
- Mongoose 9

### Deployment
- Vercel — Frontend hosting
- Render — Backend hosting
- MongoDB Atlas — Database hosting

## Features

### 1. Authentication and Role-Based Access
The application supports two primary roles:

- Inventory Manager
  - Manage inventory items and categories.
  - Create and manage locations.
  - Configure reorder levels.
  - Record receipts, issues, transfers, and adjustments.
  - Assign staff members to locations.
  - View inventory and movement information across all locations.
- Warehouse Staff
  - View inventory relevant to assigned locations.
  - Record stock receipts, issues, and transfers at assigned locations.
  - Access item movement history.
  - Add item timeline notes where permitted.

Authorization is enforced through backend middleware and server-side checks, not just frontend visibility.

### 2. Inventory and Item Management
- Create and manage inventory items.
- Maintain unique SKUs.
- Organize items using categories.
- Configure units of measurement and reorder levels.
- Search and filter inventory.
- Archive and restore items without destroying their movement history.

### 3. Stock Movement Management
The application supports four movement types:

| Movement | Description |
| --- | --- |
| **Receipt** | Adds stock to a location. |
| **Issue** | Removes stock from a location. |
| **Transfer** | Moves stock between two locations. |
| **Adjustment** | Records a manager-authorized stock correction with a reason. |

Each movement records the relevant item, quantity, location information, actor, and timestamp.

### 4. Append-Only Stock Ledger
Stockroom follows a ledger-based inventory model:
- Stock movements are treated as permanent records.
- The API exposes no movement update/delete route, and Mongoose middleware rejects application-level updates and deletes.
- On-hand stock is derived from movement records.
- Stock-changing operations use MongoDB transactions and fail safely if the deployment does not support them.
- Issues and transfers that would result in negative stock are rejected.
- Adjustments require a reason.

This approach provides traceability and prevents direct manipulation of stock quantities.

### 5. Staff and Location Assignments
- Support multiple staff members per location.
- Assign one staff member to multiple locations.
- Restrict staff movement operations to assigned locations.
- Staff on-hand quantities are limited to assigned locations; low-stock status uses the required global total.
- Allow managers to operate across all locations.
- Restrict assignment management to managers.

### 6. Inventory Search and Filtering
The inventory listing supports:
- Search by item name and SKU.
- Category filtering.
- Location filtering.
- Archived status filtering.
- At-or-below-reorder filtering.
- Sorting by name, on-hand quantity, and reorder level.
- Server-side pagination with total match counts.

### 7. CSV Import and Export
- Bulk import inventory items using CSV files.
- Bulk import stock receipts.
- Process valid rows even when other rows contain errors.
- Return row-level validation and error reports.
- Export current stock positions by item and location.

### 8. Dashboard and Analytics
The dashboard provides an overview of inventory operations, including:
- Active inventory items.
- Items at or below reorder level.
- Movements recorded today.
- Distinct items moved during the current week.
- Stock distribution by category.
- Stock distribution by location.
- Receipt and issue trends over the last eight weeks.

### 9. Item Timeline and Audit History
Each item has a timeline that records:
- Item creation.
- Changes to item fields (with previous and updated values).
- The user responsible for each change.
- Notes recorded by staff and managers.

Timeline entries are immutable for auditability.

### 10. Low-Stock Alerts
- Identify items whose total stock across all locations is at or below their reorder level.
- Display low-stock alerts in the application.
- Allow managers to dismiss alerts for specific items.
- Automatically reopen an alert when stock rises above the reorder level and subsequently falls to or below it again.

## Architecture Overview

Stockroom follows a client-server architecture:

```text
React + Vite Frontend
        │
        │  HTTP / REST API (JWT Bearer Auth)
        ▼
Node.js + Express Backend
        │
        │  Mongoose ODM
        ▼
MongoDB Atlas (Replica Set)
```

### Request Flow
1. A user signs in through the React frontend (`/login`).
2. The frontend sends the login request to `POST /api/auth/login` on the Express API.
3. The backend validates credentials and verifies the user.
4. A JWT is issued after successful authentication and stored in `sessionStorage`.
5. Subsequent protected requests include the `Authorization: Bearer <token>` header.
6. Backend middleware validates authentication, role permissions, and location assignments.
7. Business logic processes the requested operation and stores records in MongoDB.
8. The API returns the result to the frontend.

## Getting Started

### Prerequisites
- Node.js (`>=20.19.0`, LTS recommended)
- npm
- MongoDB Atlas account or a local MongoDB replica-set deployment
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/arpit-925/inventory-stock-control.git
cd inventory-stock-control
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create a `.env` file inside `backend/` and add:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret_at_least_32_characters
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
SEED_MANAGER_PASSWORD=your_manager_password_at_least_12_characters
SEED_STAFF_PASSWORD=your_staff_password_at_least_12_characters
```

Keep all actual credentials in environment variables. Never commit `.env` files or production secrets to Git.

### 3. Seed Demo Data
From the `backend` directory:
```bash
npm run seed
```
The seed script creates or updates demo users, categories, locations, staff-location assignments, and inventory items. It creates sample movements when the movement collection is empty.

### 4. Start the Backend
```bash
npm run dev
```
The backend will run at `http://localhost:5000` (health endpoint: `http://localhost:5000/api/health`).

### 5. Frontend Setup
Open another terminal:
```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/` (or copy `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:
```bash
npm run dev
```
The Vite development server will be available at `http://localhost:5173`.

## Demo Accounts

The seed script creates the following demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| Manager | `manager@stockroom.demo` | Value of `SEED_MANAGER_PASSWORD` |
| Staff | `staff.one@stockroom.demo` | Value of `SEED_STAFF_PASSWORD` |
| Staff | `staff.two@stockroom.demo` | Value of `SEED_STAFF_PASSWORD` |

The manager and staff passwords are configured through environment variables and are never hardcoded in frontend bundles.

## Available Backend Scripts

Run these commands from the `backend` directory:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server using Nodemon. |
| `npm start` | Start the production server. |
| `npm test` | Run the backend test suite (`node --test`). |
| `npm run test:api` | Run API integration tests (`src/api.integration.test.js`). |
| `npm run test:integration` | Run workflow and ledger integration tests. |
| `npm run seed` | Seed demo data. |

## API Health Check

The backend exposes a health endpoint at `GET /api/health`. A successful response returns:

```json
{
  "status": "ok",
  "server": "available",
  "service": "inventory-api",
  "database": "connected"
}
```

## Database-backed tests

The API, workflow, and ledger integration suites require a dedicated MongoDB replica-set database supplied through `TEST_MONGODB_URI`. Use a disposable test cluster/database only; these suites drop their uniquely named test database during teardown. They do not fall back to `MONGODB_URI`. Without `TEST_MONGODB_URI`, Node's test runner reports those cases as skipped.

## Security and Data Integrity

- Password hashing using `bcryptjs` (12 salt rounds).
- JWT-based authentication (`Authorization: Bearer` tokens).
- Role-based and location-scoped authorization middleware.
- Server-side request validation with `zod`.
- Protected API routes gated by database readiness.
- Configurable multi-origin CORS (`CLIENT_URL`) and `OPTIONS` preflight handling.
- Security headers using `helmet`.
- Environment-based configuration.
- Append-only stock movement records enforced through the application and Mongoose model middleware.
- Transactional stock operations (requires a replica-set-capable MongoDB deployment).
- Server-side validation to prevent negative stock.

## Deployment

| Component | Hosting |
| --- | --- |
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

### Deployment Configuration
1. Create and configure a MongoDB Atlas cluster (MongoDB transactions require a replica-set-capable deployment, which Atlas provides).
2. Configure backend environment variables in Render (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `CLIENT_URL`).
   - Set `CLIENT_URL` to your deployed Vercel frontend URL(s) without trailing slashes (comma-separated if supporting multiple origins).
3. Configure the existing Render web service to run `npm start` from `backend/`, set the backend variables above, and verify `/api/health`. This repository does not include a Render Blueprint file.
4. Configure `VITE_API_URL=https://inventory-stock-control-joog.onrender.com/api` in Vercel.
5. Deploy the frontend through Vercel (`frontend/vercel.json` handles SPA route rewrites).
6. Seed the database (`npm run seed`) and verify login and workflows using both manager and staff accounts.

## Project Structure

```text
inventory-stock-control/
├── backend/
│   ├── src/
│   │   ├── config/         # Environment and MongoDB connection setup
│   │   ├── middleware/     # Auth, role/location guards, rate limiter
│   │   ├── models/         # Mongoose schemas (Item, Movement, Location, etc.)
│   │   ├── routes/         # Express API routes
│   │   ├── scripts/        # Database seed script
│   │   ├── services/       # Ledger and inventory business logic
│   │   ├── utils/          # CSV parser/formatter utilities
│   │   ├── app.js          # Express app, CORS, Helmet, route mounting
│   │   └── server.js       # Server entrypoint
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Shared UI & marketing preview components
│   │   ├── pages/          # Public, auth, and workspace pages
│   │   ├── api.js          # Axios client, interceptors, error formatting
│   │   ├── App.jsx         # Lazy-loaded routes & role guards
│   │   ├── auth.jsx        # AuthContext & RequireAuth
│   │   ├── components.jsx  # Reusable Modal, Panel, Toast, EmptyState
│   │   ├── Layout.jsx      # Authenticated shell & navigation
│   │   ├── main.jsx
│   │   ├── overrides.css
│   │   ├── public.css
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── docs/
│   ├── ai-prompts.md       # AI prompts used during development
│   ├── architecture.md     # Architecture, request flow, and boundaries
│   ├── decisions.md        # Technical decisions and trade-offs
│   ├── plan.md             # Development sessions and priorities
│   └── schema.md           # Database models, relationships, and constraints
├── SUBMISSION.md
└── README.md
```

## Documentation

The `docs/` directory contains supporting project documentation:
- [`docs/architecture.md`](docs/architecture.md) — Application architecture, request flow, and design boundaries.
- [`docs/schema.md`](docs/schema.md) — Database models, relationships, and constraints.
- [`docs/plan.md`](docs/plan.md) — Development sessions, estimates, and implementation priorities.
- [`docs/decisions.md`](docs/decisions.md) — Technical decisions, alternatives, and trade-offs.
- [`docs/ai-prompts.md`](docs/ai-prompts.md) — AI prompts used during development and how their outputs were evaluated.

See [`SUBMISSION.md`](SUBMISSION.md) for evaluator notes and submission details.

## Future Improvements

- Barcode-friendly SKU lookup.
- Reorder quantity recommendations.
- Multiple units of measure with conversion.
- Cycle counts and variance reports.
- Supplier management.
- Low-stock email notifications.
- Batch and serial number tracking.

## Author

**Arpit Mishra**  
GitHub: https://github.com/arpit-925  
Built as part of Assignment 02 — Inventory & Stock Control.
