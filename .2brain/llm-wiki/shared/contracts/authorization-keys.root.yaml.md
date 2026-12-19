---
source: shared/contracts/authorization-keys.root.yaml
generated_at: 2026-12-19T10:48:55.504478+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/authorization-keys.root.yaml

## Purpose
The root fragment of the shared authorization contract. It declares the app-level vocabulary and policy for permissions: actions, implications, scopes, step-up windows, and the conventions for rules, conditions and sets. It also holds the app-level `core` rules. `npm run regenerate` splices it together with per-module fragments (`src/modules/<name>/authorization.yaml`) into the generated bundle. Its stated principle is "roles are data, permissions are code": a deployment may create roles at runtime but can never invent a rule.

## Key elements
- `version: 1`: contract schema version.
- `actions`: `read`, `create`, `update`, `delete`, `ban`, `assign`, `display`, `admin`. Module fragments extend this list at the `# %AUTHORIZATION_ACTIONS%` marker. There is no `write` and no `manage`.
- `implies`: `display` implies `read`. `admin` implies `update` and `delete`. This lets one query serve both staff and own-rows holders.
- `scopes`: `tenant` and `platform`. A caller resolves to exactly one of them. The invariant is that a tenant rule is never satisfied by a platform-scope caller, and a platform rule is never satisfied by a tenant-scope caller.
- `stepUp`: re-authentication windows in seconds, `critical: 300` and `sensitive: 900`. A rule opts in with `stepUp: critical|sensitive`.
- Splice markers `# %AUTHORIZATION_ACTIONS%`, `# %AUTHORIZATION_RULES%` and `# %AUTHORIZATION_SETS%`. The generator replaces them with content from the module fragments.
- Documented rule-level fields, with no values in this file:
  - `conditions` (a filter fragment that supports `$caller.<field>` placeholders only)
  - `credential: false` (the rule can't be minted into an API key)
  - `stepUp`
- Rule ids take the form `<action>:<subject>`, for example `display:Note`. Sets are named bundles of rules, for example `NoteDisplay`.

## Relationships
- `shared/authorization-keys.generated.yaml` is the generated bundle built from this file plus the module fragments. The `--check` step (wired into `complete`) fails the build if the bundle drifts from its sources.
- `shared/contracts/authorization-keys.kernel.yaml` is a sibling contract file.

## Notes
- Don't edit the bundle directly. Introduce verbs, rules and sets in the owning module fragment.
- The file is committed with identical bytes in `boilerplate-node-backend` and `boilerplate-php-laravel-backend`. It is excluded from the formatters, per the exclusion noted in `.prettierignore`, to avoid a silent fork.
- Sets declared here and in the fragments are listed by roles in `authorization-roles.yaml`, and `admin` holds every set by name. A new set that should reach `admin` must be added there explicitly, since there is no wildcard of any kind.
- `npm run gen:api` turns the resulting vocabulary into `api.generated/permission-vocabulary.ts` and the frontend's copy. `npm run regenerate` also writes `src/kernel/step-up.generated.ts` from `stepUp`.
- Names must not contain `self` or `any`. "Own rows" is a condition (`userId: $caller.id`), and the staff-versus-own distinction is made by action (`display` vs `read`, `admin` vs `update`/`delete`).
- Tenancy is not written in rules. The resolver injects `tenantId: $caller.tenantId` into every tenant-scope rule.
- `deletedAt: null` belongs on narrow (own or public) reads, not on staff reads, so staff can still see and restore soft-deleted rows.
- Condition field names are the model's, and each backend maps them onto its own columns.
- Rules with a `stepUp` tier, and platform rules, are never mintable as API-key credentials.
- Modules whose rows are only the caller's own things (for example `account`) have no rules.
