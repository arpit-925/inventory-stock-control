# Plan

## Progress log

### Phase 1 — repository inspection and setup

- Inspected the existing tracked files, package manifest, Git status, remote, and history. The project was a single initialization commit with documentation templates and no application source. Backend folders and the frontend directory were empty; backend dependencies were already installed.
- Kept the requested MERN direction. Added an Express application shell with security headers, CORS, JSON parsing, request logging, JSON errors, and `/api/health`; added a Vite/React light-theme shell and a development API proxy.
- Estimated: one short setup session. Actual: one short setup session so far; backend health check passed. Frontend package installation could not be completed because npm cache access is blocked, so the browser build remains unverified.
- Cut: none yet. No database or domain behavior is claimed complete.

## Work plan

- Build the database and seed flow after establishing a working API and client shell.
- Implement auth and location authorization before adding manager and staff workflows.
- Build the ledger before dashboard and alert calculations so all quantities have one source of truth.
- Leave deployment and final submission notes until the application can be verified.

- How did you break the work into sessions?
- What order did you build in, and why that order?
- What did you estimate versus what it actually took?
- What did you cut when you ran short?
