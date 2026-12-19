---
source: scenarios/access-model.ts
source_sha256: 1dba82e5c6b60d0a558aba5b802638444944537aa198eab5b62a2f778e798214
context_sha256: 2bbb296a546023b8da5bdf438a1da07fba2ec0fc87d93515961675b410bc8c81
generated_at: 2026-12-19T10:34:38.112425+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/access-model.ts

## Purpose
Seeds the access model for the demo scenarios: it creates the site (tenant) and its presets, then places the seed accounts from `scenarios/accounts.ts` into it as memberships. It lives apart from `accounts.ts` because this half drives the `access` module. `accounts.ts` holds only ids and logins, so builds with no module (such as the generated client collections) can still read it.

## Key elements
- `seedAccessModel(): Promise<void>` is the only export. It does the following:
  - It calls `accessService.bootstrapAccess('Demo')` to create the site and presets.
  - For each name in `PERSONA_NAMES`, it reads `personas.accounts[name].memberships` and calls `seedMembership(SEED_IDS[name], tenantIdOrNull, scope, role)` for every entry.
  - The tenant id is `String(tenant._id)` when `scope === 'tenant'`. Otherwise it is `null`.
  - The memberships are created in parallel with `Promise.all`, and the function resolves to `undefined`.

## Relationships
- `scenarios/accounts.ts` provides `SEED_IDS`, which maps each persona name to its account id.
- `scenarios/personas-schema.ts` provides `personas` and `PERSONA_NAMES`, which supply each account's memberships (scope and role).
- `src/modules/access/index.ts` exports `accessService`, whose `bootstrapAccess` this file calls to create the site and presets.
- `src/modules/access/tests/factories.ts` provides `seedMembership`, which does the actual membership creation.
- The header comment says `seedAccessModel` is called by both the furnished seed (`furnished.scenario.ts`) and `seedBlank` (`blank.ts`), so the two scenarios agree on who the accounts are.
- `src/modules/access/services/index.ts` and `tests/integration/access.test.ts` are graph neighbors. Nothing in this file's content shows how they interact with it.

## Notes
- `admin` gets two memberships, site owner and installation operator, because they are two separate jobs. Every other account holds at most one, so each can be logged into and tried on its own.
- A customer has no membership. That status is computed from `verifiedAt` and never granted.
- The site name `'Demo'` is hardcoded.
- Membership data is not defined here. The header comment says each account's memberships are `personas.generated.yaml`'s, so change the persona definitions, not this file, to change who holds what.
- The module doc points to `docs/modules/users.md#demo-accounts`.
