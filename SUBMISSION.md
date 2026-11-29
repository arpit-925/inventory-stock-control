# Submission

## Links

- **GitHub repository:**
- **Live application:**

## Notes for the reviewer

The application is built around two roles: Inventory Manager and Warehouse Staff. Managers can manage inventory, locations, categories, reorder levels, and staff assignments. Staff can record stock movements only at their assigned locations.

Stock quantities are calculated from the movement ledger rather than manually stored or updated. Transfers are handled as a single database transaction to keep both locations consistent.

The project includes seeded demo data so the main features can be explored after login.

The application is not publicly deployed yet. The live application link will be added once deployment is complete.

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Inventory Manager | | |
| Warehouse Staff | | |

## Stack

| Layer | What you used | Why |
|-------|---------------|-----|
| Frontend | React, Vite, Tailwind CSS | To build a responsive and simple interface for inventory operations. |
| Backend | Node.js, Express.js, Mongoose, JWT, bcrypt, Zod | To handle APIs, authentication, role permissions, validation, and business logic. |
| Database | MongoDB | To store users, items, categories, locations, and stock movement records. Transactions are used for stock transfers. |
| Hosting | Not deployed yet (Vercel for frontend and Render for backend planned) | To make the application accessible online using free hosting tiers. |

## Goal checklist

| # | Goal | Status | Notes |
|---|------|--------|-------|
| 1 | Accounts and roles | Done | Implemented manager and staff roles with server-side authorization. |
| 2 | Items | Done | Managers can create, edit, archive, and restore items. Categories and reorder levels are also supported. |
| 3 | Stock movements | Done | Supports receipts, issues, transfers, and adjustments with movement history. |
| 4 | Stock ledger | Done | Stock is calculated from ledger entries. Transfers use database transactions, and adjustments require a reason. |
| 5 | Location assignment | Done | Managers can assign staff to multiple locations. Staff permissions are checked on the server. |
| 6 | Finding items | Done | Implemented server-side search, filters, sorting, and pagination. |
| 7 | Bulk import and export | Done | Added CSV-related backend routes for item and stock operations and stock position export. |
| 8 | Dashboard | Done | Includes inventory summary, low-stock information, movement statistics, and stock breakdowns. |
| 9 | History you cannot rewrite | Done | Added item timelines for creation, field changes, and notes. |
| 10 | Low-stock alerts | Done | Added low-stock alerts with dismissal and reappearance handling when stock crosses the reorder threshold again. |

## How much time did you actually spend?

Approximately 12 hours across planning, implementation, debugging, and testing.

## What would you do next, with another 12 hours?

I would focus on improving the application through:

1. Completing deployment and testing the complete application using the live URL.
2. Performing more end-to-end testing for both manager and staff accounts.
3. Improving CSV import feedback and testing invalid rows and larger files.
4. Adding more validation and edge-case handling for stock movements and transfers.
5. Improving dashboard visualizations and the overall user experience.
6. Adding automated tests for important inventory workflows.

## What are you least happy with in this codebase, and why?

The main area I would like to improve is the overall test coverage and validation of edge cases.

The core inventory workflows are implemented, but I would like to spend more time testing scenarios such as simultaneous stock updates, invalid CSV rows, and permission restrictions across different locations.

I would also like to improve the separation of some backend responsibilities as the application grows, so that the code remains easier to maintain and extend.