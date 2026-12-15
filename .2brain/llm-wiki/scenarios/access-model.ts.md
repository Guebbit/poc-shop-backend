---
source: scenarios/access-model.ts
source_sha256: 1dba82e5c6b60d0a558aba5b802638444944537aa198eab5b62a2f778e798214
context_sha256: 2bbb296a546023b8da5bdf438a1da07fba2ec0fc87d93515961675b410bc8c81
generated_at: 2026-12-14T10:02:42.963579+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/access-model.ts

## Purpose
Seeds the demo installation's access model: one site (tenant) plus the seed accounts from `scenarios/accounts.ts`, each placed in it with its memberships. It is kept apart from `accounts.ts` because it drives the `access` module, while `accounts.ts` holds only ids and logins that module-free builds (such as the generated client collections) still read.

## Key elements
- `seedAccessModel(): Promise<void>` is the only export. It does the following:
  1. Calls `accessService.bootstrapAccess('Demo')`, which yields the tenant (and, per the doc comment, the presets).
  2. Walks `PERSONA_NAMES` and, for each persona, takes `personas.accounts[name].memberships`.
  3. Calls `seedMembership(SEED_IDS[name], tenantIdOrNull, scope, role)` for every membership.
  4. Resolves to `undefined`.

## Relationships
- `src/modules/access/index.ts` supplies `accessService`, used for `bootstrapAccess`.
- `src/modules/access/tests/factories.ts` supplies `seedMembership`, which creates each membership.
- `scenarios/personas-schema.ts` supplies `personas` and `PERSONA_NAMES`, the source of each account's memberships.
- `scenarios/accounts.ts` supplies `SEED_IDS`, which maps persona names to account ids.
- `scenarios/furnished.scenario.ts` and `scenarios/blank.ts` (`seedBlank`) both call it, per the doc comment, so the two scenarios agree on who the accounts are.
- `src/modules/access/services/index.ts` and `tests/integration/access.test.ts` are graph neighbors, but this file does not import them directly.

## Notes
- Membership scope decides the target. A `'tenant'` scope uses the bootstrapped tenant's `_id` (as a string). Any other scope passes `null`, which is the installation-wide level.
- `admin` has two memberships, site owner and installation operator, because they are two jobs. Every other account has at most one, so each can be logged into and tried on its own.
- A customer has no membership. That role is computed from `verifiedAt` and never granted.
- Memberships are seeded concurrently with `Promise.all`, after the bootstrap resolves.
- The doc comment says the membership data comes from `personas.generated.yaml`, so change roles there and not in this file.
