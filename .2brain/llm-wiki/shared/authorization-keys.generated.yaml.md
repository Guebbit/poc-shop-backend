---
source: shared/authorization-keys.generated.yaml
source_sha256: 7241e4ac8bc186172c73a86619ca1134d677e77b847a63c2848c7019b25f16e4
context_sha256: 02c8a4dfdcdb3569a7a105d8e9ecce5a66991cf7d53fb77673289a2102c56f59
generated_at: 2026-12-14T10:35:19.236027+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/authorization-keys.generated.yaml

## Purpose
The single bundle of every permission rule and action in the system, shared byte-for-byte between `boilerplate-node-backend` and `boilerplate-php-laravel-backend`. It is generated: `npm run regenerate` splices it from per-module fragments (`src/modules/<name>/authorization.yaml`) plus a root residual for app-level `core` rules. It exists so that roles stay data while permissions stay code. A role can only reference rules declared here, so a rule nothing checks can never be granted.

## Key elements
- **`version`**: schema version (`1`).
- **`actions`**: the action vocabulary: `read`, `create`, `update`, `delete`, `ban`, `assign`, `display`, `admin`, `checkout`, `override`, `export`, `sweep`, `start`, `receive`. There is no `manage` and no `write`. Module-level `actions:` are joined in at a marker.
- **`implies`**: staff actions that also answer plain ones. `display` implies `read`. `admin` implies `update` and `delete`.
- **`scopes`**: `tenant` and `platform`. A caller resolves to exactly one.
- **`stepUp`**: re-authentication windows in seconds (`critical: 300`, `sensitive: 900`). A rule may carry `stepUp: critical | sensitive`. Per the header comments, `npm run regenerate` also writes a generated step-up file from these values.
- **`rules`**: the list of rules. Each has `action`, `subject`, `module`, `scope`, `description`, and optional `conditions`. Its id is `<action>:<subject>`, for example `display:Note`. The visible part covers `products` (read, display, create, update, delete) and the start of `cart`, whose `checkout` rule exists because spending a basket depends on the account.
- **Rule options (documented in comments)**: `conditions` (such as `active: true`, `deletedAt: null`, `userId: $caller.id`), `stepUp`, and `credential: false`.

## Relationships
- `docs/reference/permission-vocabulary.md` documents the vocabulary this file defines. Per the header comments, `npm run gen:api` turns this file's vocabulary into generated TypeScript for the backend and the frontend.
- `shared/cases/authorization.cases.yaml` is the neighbouring case file for authorization checks.
- The header comments say roles list permission sets in a separate roles file. Guards ask only `(action, subject)`.

## Notes
- Do not edit by hand. Add verbs, rules and sets in the owning module's fragment. `--check` (wired into `complete`) fails the build if the bundle drifts.
- The file is excluded from the formatters' reach (see the exclusion in `.prettierignore` and the formatter config), so two formatters cannot fork it.
- Invariant: a tenant rule can never be satisfied by a platform-scope caller, nor a platform rule by a tenant-scope caller.
- Names never contain `self` or `any`. "Own rows" is a condition such as `userId: $caller.id`. The staff/own distinction is made by the action (`display` vs `read`, `admin` vs `update`/`delete`).
- Tenancy (`tenantId: $caller.tenantId`) is injected by the resolver on every tenant rule and is never written in the file.
- `$caller.<field>` is the only placeholder grammar. Condition field names belong to the model and each backend maps them to its own columns.
- `deletedAt: null` appears on narrow reads, not on staff-wide reads, so staff can still see and restore soft-deleted rows.
- A rule with a `stepUp` tier, and any platform rule, is never mintable as an API key. `credential: false` also blocks minting.
- Modules whose rows are only the caller's own things (for example `account`) deliberately have no rules.
