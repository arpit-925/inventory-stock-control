# AI prompts used

This log records the substantive prompts from this development session and corrections made after running the code. User-provided master prompts are summarized by their exact purpose rather than copied in full.

## 1. Repository inspection and Phase 1

### Prompt

The pasted “COMPLETE MASTER DEVELOPMENT PROMPT” asked to inspect the existing repository, report its frontend/backend/dependencies/Git state and missing requirements, then begin Phase 1 without generating the whole application at once. It required a white/light theme and honest verification.

### What you got

The repository inspection found only documentation templates, backend dependencies with empty source directories, an empty frontend, and one initial Git commit. The first implementation added the Express health endpoint, environment template, and React/Vite shell.

### What you corrected

The first npm attempt could not use the user-level cache in the sandbox. Moving the npm cache into `frontend/.npm-cache` (ignored by Git) let npm expose a dependency conflict: `@vitejs/plugin-react@latest` required Vite 8 while the project uses Vite 6. The plugin was pinned to compatible 4.x, install succeeded, and the production build passed.

## 2. End-to-end execution

### Prompt

The pasted “MASTER EXECUTION PROMPT — END-TO-END DEVELOPMENT” asked to continue from the Phase 1 handoff, inspect current state, build all ten required goals incrementally, keep the light theme, test, document, and prepare deployment without claiming unverified work.

### What you got

The implementation added Mongoose models, initial API routes for auth/master data/items/movements, ledger aggregation, a seed script, alert/dashboard/CSV endpoints, and corresponding browser screens.

### What you corrected

The first Mongoose movement validation hook used a `next` callback. With the installed Mongoose version, validate middleware did not receive `next`; the test failed with `TypeError: next is not a function`. The hook was changed to synchronous middleware and tests then passed. A CSV parser draft also had a missing closing parenthesis, caught by `node --check`; it was fixed and parser/escaping tests were added.

The dependency audit also surfaced advisories in the original router and nodemon ranges. React Router was upgraded to v7 and nodemon was pinned to the audited compatible version; both package audits then reported zero vulnerabilities.

### Remaining verification

The local MongoDB replica set and both seeded roles are verified. Ledger/workflow integration now covers timeline history, item CSV partial success, dashboard aggregates, alerts, access scopes, and edge cases. Browser visual QA and deployment remain unverified; see `docs/plan.md` for the current checklist.
