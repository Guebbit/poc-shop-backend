---
source: src/kernel/access/tenant.ts
source_sha256: 4b12518f0ac4e172fa10159fe09608f5f82155082914f2889905e9470294e94b
context_sha256: 08c62cfb896b84062b94f0b79154e0a8cc8b42e4402b21d34d81413191f0773d
generated_at: 2026-12-14T11:19:09.789349+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/access/tenant.ts

## Purpose
Defines the single pinned `_id` of the deployment's one site and acts as the only place callers import it from. It lives in its own file so `permissions.ts` and other modules can import it without creating a dependency cycle.

## Key elements
- `DEPLOYMENT_TENANT_ID` — the constant `'65dd20000000000000000001'`. It uses the same format and vintage as the ids in `@scenarios/accounts`.

## Relationships
- `src/kernel/permissions.ts` uses it to address the site in production code (`anonymousCaller`, `SYSTEM_ACTOR`), per the file's own docs.
- The file's comments say that "the modules that also need it" import it. The listed neighbors in `src/modules/access`, `src/modules/account` and `src/modules/api-keys` (services, tests) and `scenarios/webhooks.ts` are graph neighbors of this file. The file itself doesn't show which of them import it or how they use it.

## Notes
- The name refers to the deployment, not the demo. A `DEMO_` prefix would describe a scenario that is absent in production.
- The id is fixed at build time instead of being looked up at boot, like Django's `SITE_ID`. This works because there is one site per database.
- A module that stores the site row sets this id on INSERT only. The id therefore survives reseeds. `emptyDatabase()` (never `dropDatabase()`) leaves the row in place, and a from-empty reseed recreates the same id.
