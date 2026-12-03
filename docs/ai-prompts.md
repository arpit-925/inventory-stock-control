# AI prompts

## Source and completeness note

The entries below are retrospective summaries, not verbatim prompts. The original conversation transcripts for the early implementation are not present in the repository, so their exact wording, chronology, and completeness cannot be verified or reconstructed honestly. Treat the summaries as project notes, not as the assignment's required prompt evidence. Preserve future prompt records verbatim if a complete prompt-history deliverable is required.

## Getting the project started

### Prompt summary (not verbatim)

Inspect the existing repository, explain what is already there and what is missing, then begin the first implementation phase. Keep the light design and build the application in stages instead of generating everything at once.

### What you got

The initial inspection found mostly documentation, an empty frontend, and backend dependencies without application code. The first pass added the Express health endpoint and a React/Vite shell.

### What you corrected

The first dependency install ran into a sandbox cache restriction. After moving the cache into an ignored project folder, npm showed that the newest React Vite plugin expected a newer Vite version. The plugin was pinned to a compatible release and the frontend build passed.

## Building the inventory workflows

### Prompt summary (not verbatim)

Continue from the Phase 1 handoff and implement the required inventory features in stages. Preserve the light theme and existing architecture, test the workflows, document the work, and be clear about anything that has not been verified.

### What you got

The project grew to include the MongoDB models, authentication and role checks, item and movement APIs, ledger-derived stock, dashboard and CSV features, and the main application screens.

### What you corrected

An early Mongoose validation hook used a `next` callback that the installed Mongoose version did not provide. The test exposed the error, so the hook was changed to synchronous validation. A CSV parser draft also had a syntax error, caught by `node --check`, and was corrected. Dependency audit findings led to compatible router and nodemon versions being selected.

## Investigating item editing in production

### Prompt summary (not verbatim)

The first item-edit request asked to trace the edit form through Axios, authentication, the item route, validation, and MongoDB; investigate the deployed `PATCH` network error; preserve manager-only editing and ledger-derived stock; improve error handling; and run the relevant checks.

### What you got

The source showed that the form submits `PATCH /api/items/:id` with the expected fields and bearer token. The backend has a manager-only route with validation. I initially suspected that Render’s `CLIENT_URL` was missing or stale and changed the production CORS fallback.

### What you corrected

You pointed out that Render already had the Vercel URL in `CLIENT_URL`. That made the original CORS diagnosis an assumption, so I checked the live API instead. Its health endpoint returned `200` with MongoDB connected; the Vercel-origin `PATCH` preflight returned `204` with the required method and headers; and a PATCH with an invalid token returned a CORS-readable `401`. Those checks show that CORS, database readiness, and route registration were working at the time of inspection. They do not verify an authenticated manager update.

## Checking the complete create and edit flow

### Prompt summary (not verbatim)

The follow-up asked to verify manager item creation and editing end to end, including validation, duplicate SKUs, permissions, persistence, and the effect on stock. It also asked for integration coverage and explicitly said not to claim success without a successful test.

### What you got

The existing forms already sent the expected item fields, while the backend kept stock in the movement ledger. I updated the create and edit modals to show API errors, prevent duplicate submissions, and refresh after success. I expanded the opt-in workflow integration test to cover item creation, editing all requested fields, invalid data, duplicate SKUs, invalid IDs, and staff restrictions. Test database names were shortened to fit MongoDB’s limit, and database-backed tests were made to require a dedicated `TEST_MONGODB_URI` rather than falling back to the app’s normal database.

### What you corrected

The production CORS check still did not explain the manager’s `ERR_NETWORK`. I could not use a manager session or access the matching Render log entry, so I stopped short of claiming the update was fixed or persisted. The frontend build passed and the regular backend suite passed, but the database integration and API tests were skipped because no dedicated test database or test API credentials were configured. The remaining correction is to diagnose the authenticated PATCH using its Render log entry and browser Network result, with tokens removed.
