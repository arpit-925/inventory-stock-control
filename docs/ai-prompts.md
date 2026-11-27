# AI prompts

The prompts you actually used, in the order you used them, grouped by what you were trying to achieve. For each significant one: what you asked, what you got back, and what you had to correct.

Include at least one prompt that produced something wrong, and what you did about it.

If you did not use AI at all, say so here, and describe your process instead.

## Repository inspection and Phase 1 foundation

### Prompt

“Develop the complete Inventory & Stock Control application in the existing repository, preserving its stack, proceeding phase by phase, and starting with repository inspection and Phase 1. Use a white light theme. Keep documentation and verification aligned with what is actually implemented.”

### What you got

The initial inspection found documentation templates and an empty application scaffold. Phase 1 added an Express health endpoint and a basic React/Vite shell.

### What you corrected

The first frontend install attempt failed because npm could not write its cache under the user profile in the sandbox. A permission-elevated retry did not complete in a reasonable time and was stopped; the build remains unverified.
