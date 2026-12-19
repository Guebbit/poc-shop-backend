---
source: shared/cases/authorization.cases.yaml
<<<<<<< HEAD
source_sha256: 97fb6240b27ab3a9f655471339b8ed6859c8e106ca573cce294fcd5d5b391506
context_sha256: 9bae095e7bbc206db37a86b2276bf43da38f44824fd740e713ee72704df92563
generated_at: 2026-12-14T10:35:33.456693+00:00
=======
source_sha256: 49753052425d6345d3b61935b1bdbda00fb5fad162e141cbceca284b246aaab2
context_sha256: 8be8e649a83aa7d9da7f3344a007ed4733478235690af22b151d63d181e2e4fe
generated_at: 2026-12-19T06:09:18.789370+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# shared/cases/authorization.cases.yaml

## Purpose
<<<<<<< HEAD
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
=======
A language-neutral table of authorization test cases that both backends (`boilerplate-node-backend`, using CASL, and `boilerplate-php-laravel-backend`, using an evaluator over `spatie/laravel-permission`) must answer identically. The file is committed byte-for-byte in both repositories, and each runs every case against its own implementation. It deliberately favors deny cases. Each `allow` exists as a control proving that the neighbouring `deny` came from the rule and not from an evaluator that refuses everything.

## Key elements
- `version: 1` and a top-level `cases:` list.
- **Case shape:**
  - `name`: a one-sentence description of the case.
  - `caller`: the resolved caller. It has `id`, `scope` (`tenant` or `platform`, never both) and `tenantId`. Its rules come either from a raw `permissions` list (such as `read:User`) or from a preset `role` that is optionally paired with an `audience`.
  - `action`: one of the actions in `authorization-keys.generated.yaml`.
  - `subject`: the CASL subject type.
  - `resource`: the row's attributes. If it is absent, the question is about the action alone, as a route guard asks.
  - `expect`: `allow` or `deny`.
- **Case groups visible in the file:**
  - **Scope invariant:**
    - A tenant admin is denied `read` on `ObservabilitySnapshot`.
    - A platform operator holding `read:ObservabilitySnapshot` is allowed.
    - A bare `manage` is denied even for a caller holding every tenant rule.
    - A tenant caller holding a platform rule by mistake is denied.
  - **Notes ownership:**
    - `update:Note` allows editing only the caller's own notes.
    - `admin:Note` allows editing anyone's.
    - `update:Note` alone does not allow `delete`.
  - **Visibility:** a guest cannot read an inactive `Locale`.
  - **Separated actions on `User`:** `update`, `ban` and `delete` are independent.
  - **Audit log:** it is readable with `read:AuditLog` and is not updatable by anyone. Unknown subjects are denied.
  - **Role cases:**
    - `editor` may not read `User`.
    - `moderator` may `ban` a `User` but may not read `AuditLog`.
  - **Dictionary rules on their own:** `create:Locale`, `display:Locale` (which reads a draft locale) and `read:Translation`.
  - **Locale and Translation independence:** holding `update:Translation` grants nothing on `Locale`.

## Relationships
- `shared/authorization-keys.generated.yaml` is the source of the valid `action` values, and the cases' permission strings follow its `action:Subject` form.
- `shared/rules/authorization-roles.generated.yaml` is where each backend expands a case's `role` (and `audience`) into rules. Role cases therefore follow product role changes.
- `scripts/audit/tier-parity/tier-parity.ts` is a graph neighbour. Its exact interaction is not visible in this file's content.
- `shared/cases/crypto.cases.yaml` and `shared/cases/env-booleans.cases.yaml` are sibling shared case files for other concerns. They are not referenced from this file.

## Notes
- Role-based cases track the product when a role changes. Raw `permissions` cases pin one specific rule.
- Comments in the file call out that no shipped role holds exactly the `Locale` plus `Translation` rule set, because `translator` was folded into `editor`. Those raw-permission cases cover the rules themselves, which keeps a words-only role expressible.
- A `null` caller `id` models a guest.
- Edits must keep the file identical in both repositories.
>>>>>>> core
