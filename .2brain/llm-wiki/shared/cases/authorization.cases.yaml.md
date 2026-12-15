---
source: shared/cases/authorization.cases.yaml
source_sha256: 97fb6240b27ab3a9f655471339b8ed6859c8e106ca573cce294fcd5d5b391506
context_sha256: 9bae095e7bbc206db37a86b2276bf43da38f44824fd740e713ee72704df92563
generated_at: 2026-12-14T10:35:33.456693+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/authorization.cases.yaml

## Purpose
A backend-agnostic table of authorization cases that both `boilerplate-node-backend` (CASL) and `boilerplate-php-laravel-backend` (an evaluator over `spatie/laravel-permission`) must answer identically. The file is committed byte-for-byte in both repos, and each repo runs every case against its own implementation. It is mostly deny cases. Each `allow` is a control for a neighbouring `deny`, showing the deny came from the rule and not from an evaluator that refuses everything.

## Key elements
- **Header comment**: explains the conventions, including that every case should be a one-sentence claim.
- **`version: 1`** and a top-level **`cases:`** list.
- **Case fields**:
  - `name`: a sentence stating the claim.
  - `caller`: has `id`, `scope` (`tenant` or `platform`, never both), `tenantId` (null for platform), and rules given in one of two ways. A raw `permissions` list pins specific rules. A preset `role`, optionally with an `audience`, is expanded by each side from `shared/rules/authorization-roles.generated.yaml`.
  - `action`: one of the actions in `authorization-keys.generated.yaml`.
  - `subject`: the CASL subject type.
  - `resource`: the row's attributes. If absent, the question is about the action alone, as a route guard would ask.
  - `expect`: `allow` or `deny`.
- **Sections visible**:
  - **Scope invariant**: platform vs tenant, in both directions. It covers a wildcard `manage` not crossing scopes, and mis-seeded wrong-scope rules being inert.
  - **Tenancy**: cross-site access is denied. A caller is resolved into one site at a time.
  - **Ownership**: `read:Order`, `read:Payment` and `update:Note` cover own rows only. `display:Order`, `display:Payment` and `admin:Note` cover everyone's rows without granting delete. A null-id caller owns nothing.
  - **Visibility**: row-level `active` gating on `Product` and `Locale`. `read:` hides inactive rows and `display:Product` shows them.
  - **Separated actions**: the section begins at the end of the visible content. Earlier cases already show `export:Order` and `create:Refund` as distinct from read.

## Relationships
- `shared/authorization-keys.generated.yaml`: the source of the valid `action` values for cases.
- `docs/reference/permission-vocabulary.md`: documents the permission vocabulary (such as `read`, `display`, `admin`, `export`) that these cases exercise.
- `scripts/audit/spec-gaps/SKILL.md`: a neighbouring audit skill. The visible content does not show how it uses this file.

## Notes
- Because the file must stay byte-identical across the two repos, edit it in both.
- Use a raw `permissions` list to test the model itself. Use `role` to track product changes when a role is redefined.
- Permission strings use the form `action:Subject`, for example `display:Order`.
- Every `allow` should have a neighbouring `deny` it controls for.
