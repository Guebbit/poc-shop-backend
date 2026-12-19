---
source: shared/contracts/authorization-keys.root.yaml
<<<<<<< HEAD
source_sha256: 807a715b95dca9d0e3b78e26b6369090e807bf8d52e4104306c7ccce8cccd9dd
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:37:21.403935+00:00
=======
generated_at: 2026-12-19T06:09:57.795689+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/authorization-keys.root.yaml

## Purpose
<<<<<<< HEAD
The root residual of the generated authorization "bundle": the single declaration of every permission rule and permission set. `npm run regenerate` splices it together with one fragment per owning module; this file contributes the vocabulary, scopes, step-up tiers, and the app-level `core` rules. It is committed byte-identical in `boilerplate-node-backend` and `boilerplate-php-laravel-backend`, so both backends share one permission model.

## Key elements
- `version: 1`: schema version.
- `actions`: the base verbs `read`, `create`, `update`, `delete`, `ban`, `assign`, `display`, `admin`. Module-declared actions are joined in at `# %AUTHORIZATION_ACTIONS%`. `write` and `manage` are deliberately absent.
- `implies`: `display` also answers `read`; `admin` also answers `update` and `delete`. This lets one query serve both the own-rows rule and the staff rule.
- `scopes`: `tenant` and `platform`. A caller resolves to exactly one.
- `stepUp`: re-authentication windows in seconds (`critical: 300`, `sensitive: 900`). A rule may carry `stepUp: critical | sensitive`. The comments say `npm run regenerate` writes a generated step-up file from it.
- Splice markers `# %AUTHORIZATION_ACTIONS%`, `# %AUTHORIZATION_RULES%` and `# %AUTHORIZATION_SETS%`: where fragment content is inserted.
- Header comments define the model:
  - Three layers: rule (`<action>:<subject>`, optionally with `conditions`), permission set, role (a list of sets).
  - Optional rule fields `stepUp`, `credential: false` and `conditions`.

## Relationships
This file has no graph neighbors. Its comments mention the following by name, but none are tracked as dependencies:
- Per-module authorization fragments, spliced in at the markers.
- A separate roles file, where roles list sets by name and `admin` lists every set.
- `npm run regenerate` and `--check` (wired into `complete`): generation and drift detection.
- `npm run gen:api`: generates the permission vocabulary for the backend and the frontend's copy.
- Formatter configuration, which excludes this file from formatting.

## Notes
- Don't add verbs, rules or sets here. They belong in the owning module's fragment, and `--check` fails the build if the bundle drifts.
- The file has no wildcard of any kind (no `manage`, no `all`). `admin` holds everything by listing every set by name in the roles file.
- Roles are data and may be created at runtime. Rules are code and cannot be invented by a deployment.
- The core invariant: a tenant rule is never satisfied by a platform-scope caller, and a platform rule is never satisfied by a tenant-scope caller.
- Naming: no `self` or `any` in names. "Own rows" is a condition such as `userId: $caller.id`. Staff doors use `display` and `admin` instead.
- Conditions:
  - `$caller.<field>` is the only placeholder grammar.
  - Field names are the model's own, and each backend maps them to its columns.
  - Tenancy (`tenantId: $caller.tenantId`) is injected by the resolver on every tenant-scope rule, never written in a rule.
  - `deletedAt: null` appears on narrow reads only, so staff can still see and restore soft-deleted rows.
- Credentials: a rule with `credential: false`, a `stepUp` tier, or platform scope cannot be minted into an API key.
- Modules whose rows are only the caller's own things (such as `account`) deliberately have no rules.
- Excluded from both repos' formatters, as `spectral.yaml` is, to avoid a silent fork.
=======
This file is the shared, generated root of the permission model: the action vocabulary, scopes, step-up windows, and the splice markers for rules and permission sets. `npm run regenerate` builds the full bundle from this root residual plus one `authorization.yaml` fragment per owning module, and `--check` fails the build if the bundle drifts. The file is committed byte-identical in `boilerplate-node-backend` and `boilerplate-php-laravel-backend`.

## Key elements
- `version: 1`: schema version.
- `actions`: `read`, `create`, `update`, `delete`, `ban`, `assign`, `display`, `admin`. Module-declared actions are joined at `# %AUTHORIZATION_ACTIONS%`.
- `implies`: `display` implies `read`, and `admin` implies `update` and `delete`. The ability emits the implied rules beside the staff rule, so one query serves both the own-rows and staff cases.
- `scopes`: `tenant` and `platform`. A caller resolves to exactly one. The invariant is that a tenant rule is never satisfied by a platform caller, and a platform rule is never satisfied by a tenant caller.
- `stepUp`: `critical: 300` and `sensitive: 900` (seconds). A rule can carry `stepUp: critical | sensitive`, and `requirePermission` then demands a sign-in within that window. The `NODE_REAUTH_TIME_*` environment variables override the defaults. The comments say `npm run regenerate` generates a step-up file from these values rather than reading them at boot.
- Rule fields documented in comments: `action`, `subject`, `conditions`, `stepUp`, `credential: false`. A rule's id is `<action>:<subject>`.
- `# %AUTHORIZATION_RULES%` and `# %AUTHORIZATION_SETS%`: the markers where module fragments are spliced in.

## Relationships
- `src/modules/access/authorization.yaml` is a module fragment (the `access` module). Its rules, sets and `actions:` are spliced in at the markers. A verb, rule or set is introduced in its owning fragment, never directly in the bundle.
- `shared/contracts/authorization-keys.kernel.yaml` is a graph neighbor. Nothing in this file shows how the two interact.
- The comments also refer to `authorization-roles.yaml`, where roles list permission sets (and `admin` lists every set by name), and to `npm run gen:api`, which turns the joined vocabulary into a generated permission-vocabulary file and the frontend's copy. Neither is a graph neighbor of this file.

## Notes
- Don't edit it by hand for rules or sets. Edits go in the module fragment.
- It is excluded from the formatters (see `.prettierignore` and the formatter config) so the two repos don't fork its bytes.
- There is no wildcard: no `manage`, no `all`. `admin` gets its access by listing every set in `authorization-roles.yaml`.
- Roles are data and may be created at runtime. Rules are code and can't be invented by a deployment.
- Names carry no `self` or `any`. "Own rows" is a condition such as `userId: $caller.id`. Staff actions (`display`, `admin`) are what distinguish "every row" from the own-rows `read`, `update` and `delete`.
- `$caller.<field>` is the only placeholder grammar. Tenancy (`tenantId: $caller.tenantId`) is injected by the resolver and never written in a rule.
- Condition field names are the model's own, and each backend maps them to its columns. `deletedAt: null` belongs on narrow reads, not wide ones, so staff can still see soft-deleted rows.
- A rule can opt out of API-key minting with `credential: false`. Platform rules and rules with a `stepUp` tier are never mintable.
- `write` is deliberately absent, so create, update and delete stay separate rules.
>>>>>>> core
