---
source: shared/authorization-keys.generated.yaml
source_sha256: cd0f9b577b14b6842289c20d97f7b902f0bc0954bc84e67ca6243c06d0b7fa78
context_sha256: c5d1a0baf76e0fe6a40c2ba3cb401465093968d39cd5870b5f79376ae047cd34
generated_at: 2026-12-19T10:47:03.808618+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/authorization-keys.generated.yaml

## Purpose
The generated, committed bundle of every permission rule, action verb and scope in the application. `npm run regenerate` builds it from one fragment per module (`src/modules/<name>/authorization.yaml`) plus a root residual for app-level `core` rules. `--check` (wired into `complete`) fails the build if the bundle drifts from those sources. The same bytes are committed in `boilerplate-node-backend` and `boilerplate-php-laravel-backend`. Roles are data and permissions are code: a deployment can create roles at runtime but can't invent a rule, and role assignment validates against this file.

## Key elements
- **`version`**: schema version (`1`).
- **`actions`**: the action vocabulary: `read`, `create`, `update`, `delete`, `ban`, `assign`, `display`, `admin`, `checkout`, `override`, `export`, `sweep`, `start`, `receive`. Each module's own `actions:` is joined in at a marker. `write` and `manage` are deliberately not declared, and there are no wildcards.
- **`implies`**: `display` also answers `read`. `admin` also answers `update` and `delete`. This lets one query serve both own-rows rules and staff rules.
- **`scopes`**: `tenant` and `platform`. A caller resolves to exactly one. A tenant rule can never be satisfied by a platform caller, or the reverse.
- **`stepUp`**: re-authentication windows in seconds (`critical: 300`, `sensitive: 900`). A rule can carry `stepUp: critical | sensitive`, and `requirePermission` enforces it.
- **`credential`**: a rule may set `credential: false` to mark it as not mintable into an API key. Rules with a `stepUp` tier and platform rules are never mintable. If the field is absent, the rule may be minted.
- **Conditions grammar** (documented in comments): a rule's `conditions` is a filter fragment that must also hold of the row. The only placeholder is `$caller.<field>`. Field names are the model's own, and each backend maps them to its columns. Tenancy (`tenantId: $caller.tenantId`) is injected by the resolver and never written in the file.
- **`rules`**: the rule list. Each rule has `action`, `subject` (singular CASL subject), `module`, `scope`, `description`, and optional `conditions`. The id is `<action>:<subject>` and must be unique. The visible entries are the `products` rules (`read`, `display`, `create`, `update`, `delete` on `Product`) and the start of the `cart` section.

## Relationships
- `shared/contracts/authorization-keys.kernel.yaml` and `shared/contracts/authorization-keys.root.yaml` are the contract and source inputs for the bundle. The root file is the residual of app-level `core` rules.
- `shared/cases/authorization.cases.yaml` and `shared/cases/permission-model-version.cases.yaml` are shared test cases for this model and its version.
- `scripts/audit/tier-parity/tier-parity.ts` and `scripts/audit/spec-drift/SKILL.md` are audit tooling around cross-repo and spec consistency. They exist because the file is shared byte-for-byte between two repos.

## Notes
- Don't edit by hand. Introduce verbs, rules and sets in the owning module fragment, then run `npm run regenerate`.
- Per the header comments, `npm run gen:api` turns the vocabulary into a generated permission-vocabulary file (and the frontend's copy), and `npm run regenerate` writes a generated step-up file from `stepUp`. Permission sets are listed by roles in a separate roles file.
- The file is excluded from the formatters (see `.prettierignore` and the dprint config) so the two repos can't silently diverge.
- Narrow reads carry `deletedAt: null`, and wide staff reads (`display`) don't, so staff can still see and restore soft-deleted rows. Only subjects that have the column may use the condition.
- Modules whose rows are only ever the caller's own (e.g. `account`) deliberately have no rules.
- Roles are lists of sets only, with no level, rank or wildcard. Guards ask only `(action, subject)`, never a rule or set name.
- The `self` and `any` words are banned in rule names. "Own rows" is expressed as a condition such as `userId: $caller.id`.
