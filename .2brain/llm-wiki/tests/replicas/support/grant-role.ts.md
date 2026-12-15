---
source: tests/replicas/support/grant-role.ts
source_sha256: d9ff40eb33ea0f56080547313179c15c813634ce91e7b7ea95421e0246b097d3
context_sha256: 64e974773ea8ee152ba82dc0eb3a11d96ede89e3e8a80c42174aaa64a8ed3ff1
generated_at: 2026-12-14T15:55:40.537057+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/replicas/support/grant-role.ts

## Purpose
A standalone script that gives one account a staff role and marks its authenticator app as armed (a staff role is withheld without one), then exits. It works like an operator's seed, but for the multi-copy (replicas) test suite. The sign-up route only creates customers, so test cases that need a role the shop doesn't hand out call this script, which goes directly to the stores.

## Key elements
- **Command-line arguments**: `[userId, role, platform]` are read from `process.argv.slice(2)`. Run it as `node --import tsx <this file> <userId> <role> [platform]` with the copies' environment.
- **Script body** (run through `runScript`):
  1. `startJob()` starts the database.
  2. It seeds a membership with `seedMembership`:
     - If `platform` is the literal string `'platform'`: `seedMembership(userId, null, 'platform', role)`, a tenant-less operator-side role.
     - Otherwise: `seedMembership(userId, DEPLOYMENT_TENANT_ID, 'tenant', role)`, a site role.
  3. It runs `userRepository.updateMany({ _id: userId }, { $set: { authenticatorEnabledAt: new Date() } })` to mark the authenticator as enabled.
  4. `stopDatabase()` runs as the final cleanup step.

## Relationships
- `scripts/run-script.ts`: provides `runScript`, which wraps the job. The first argument is `undefined`, the second is the job, and the third is the cleanup (`stopDatabase`). The file's eslint-disable comment says it never rejects and that failure is reported through the process exit code.
- `src/infrastructure/config/dotenv.ts`: imported for its side effect, to load the environment.
- `src/infrastructure/runtime/mongoose-boot.ts`: imported for its side effect, before any model loads, because Mongoose defaults are read at schema build.
- `src/infrastructure/runtime/database.ts`: provides `startJob` and `stopDatabase`.
- `src/kernel/access/tenant.ts`: provides `DEPLOYMENT_TENANT_ID`, the tenant for site roles.
- `src/modules/access/tests/factories.ts`: provides `seedMembership`.
- `src/modules/users/tests/factories.ts`: provides `userRepository`, used to set the authenticator timestamp. The users module's `repository.ts` is a neighbor, but this file does not import it directly.

## Notes
- The import order matters: dotenv first, then mongoose-boot, then anything that loads models.
- There is no argument validation. Missing or invalid `userId` or `role` values are passed straight through.
- Only the exact string `platform` selects the operator-side scope. Any other third argument, or none, gives a tenant role.
