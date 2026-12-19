---
source: scenarios/access-model.ts
source_sha256: 1dba82e5c6b60d0a558aba5b802638444944537aa198eab5b62a2f778e798214
context_sha256: 2bbb296a546023b8da5bdf438a1da07fba2ec0fc87d93515961675b410bc8c81
<<<<<<< HEAD
generated_at: 2026-12-14T10:02:42.963579+00:00
=======
generated_at: 2026-12-19T06:00:57.668887+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scenarios/access-model.ts

## Purpose
<<<<<<< HEAD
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
=======
Seeds the access model for the demo scenarios: it bootstraps a site (tenant) with its presets and places the seed accounts from `scenarios/accounts.ts` into it as memberships. It is kept apart from `accounts.ts` because this half drives the `access` module, while `accounts.ts` holds only ids and logins, which builds with no module (such as the generated client collections) still read.

## Key elements
- `seedAccessModel(): Promise<void>` is the only export.
  - Calls `accessService.bootstrapAccess('Demo')` to create the site, which returns the tenant.
  - Then, for every name in `PERSONA_NAMES`, creates each membership listed in `personas.accounts[name].memberships`, using `seedMembership(SEED_IDS[name], tenantId | null, scope, role)`.
  - The tenant id (`String(tenant._id)`) is passed when `scope === 'tenant'`. Otherwise `null` is passed.
  - Membership creation runs in parallel through `Promise.all`, and the function resolves to `undefined`.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_IDS`, which maps each persona name to its account id.
- `scenarios/personas-schema.ts`: supplies `personas` and `PERSONA_NAMES`, which define each account's memberships.
- `src/modules/access/index.ts`: provides `accessService`, used to bootstrap the site.
- `src/modules/access/services/index.ts`: a graph neighbor of this file. The file's content shows no direct import from it.
- `src/modules/access/tests/factories.ts`: provides `seedMembership`, which creates each membership.
- `scenarios/furnished.scenario.ts` and `scenarios/blank.ts` (`seedBlank`): both call `seedAccessModel`, so the two scenarios agree on who the seed accounts are.
- `tests/integration/access.test.ts`: a graph neighbor of this file. The file's content shows no direct interaction with it.

## Notes
- `admin` gets two memberships, site owner and installation operator, because those are two separate jobs. Every other account holds at most one, so each can be logged into and tried on its own.
- A customer has no membership. The role is computed from `verifiedAt` and never granted.
- Each account's memberships come from `personas.generated.yaml`, not from values hard-coded here.
- The site is bootstrapped under the fixed name `'Demo'`.
- See `docs/modules/users.md#demo-accounts`.
>>>>>>> core
