---
source: shared/cases/authorization.cases.yaml
source_sha256: 97fb6240b27ab3a9f655471339b8ed6859c8e106ca573cce294fcd5d5b391506
context_sha256: c32d4eb0ed00af3d9e4a061106734ea455d7ea644dac9a22bc133793254b5caf
generated_at: 2026-12-19T10:47:18.947423+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/authorization.cases.yaml

## Purpose
A language-neutral table of authorization test cases that both backends (`boilerplate-node-backend`, using CASL, and `boilerplate-php-laravel-backend`, using an evaluator over `spatie/laravel-permission`) must answer identically. The file is committed byte-for-byte in both repositories, and each one runs every case against its own implementation. It is deliberately weighted toward **deny** cases, because a widened scope doesn't fail a test that only checks that the right thing is allowed. Each `allow` case is the control for a neighbouring `deny`.

## Key elements
- **`version: 1`** and a top-level **`cases:`** list.
- **Case fields**
  - `name`: a one-sentence description of the case.
  - `caller`: the resolved caller. It has `id`, `scope` (`tenant` or `platform`, never both) and `tenantId` (`null` for platform callers). Its rules come from either a raw `permissions` list (pins specific rules, e.g. `read:Product`) or a preset `role` plus optional `audience`. Each side expands roles from `shared/rules/authorization-roles.generated.yaml`.
  - `action`: one of the actions in `authorization-keys.generated.yaml`.
  - `subject`: the CASL subject type (`Order`, `Payment`, `Product`, `Note`, `Locale`, `Refund`, `ObservabilitySnapshot`, …).
  - `resource`: the row's attributes (`tenantId`, `userId`, `active`). If it is absent or `{}`, the question is about the action alone, as a route guard asks.
  - `expect`: `allow` or `deny`.
- **Sections visible in the file**
  - **Scope invariant:** platform vs. tenant callers, including the case where a rule from the wrong scope is held by mistake and must be inert. A bare `manage` is also denied even for a tenant admin holding every tenant rule.
  - **Tenancy:** a caller can never reach another tenant's rows.
  - **Ownership:** `read:Order` and `read:Payment` cover only the caller's own rows. `display:Order` and `display:Payment` are the explicit rules for reading everyone's rows. The `Note` cases contrast `update:Note` (own rows only) with `admin:Note` (any row).
  - **Visibility:** `read:Product` and `read:Locale` hide inactive rows, while `display:Product` does not.
  - **Separated actions:** cases such as `export:Order` and `create:Refund` show rules that a read rule does not imply. The visible text of this section is cut off.

## Relationships
- `shared/authorization-keys.generated.yaml`: defines the valid `action` values that cases reference.
- `shared/cases/crypto.cases.yaml`: a sibling case file in the same `shared/cases/` directory, which carries the same cross-backend parity contract for crypto behaviour.
- `scripts/audit/spec-drift/SKILL.md`: an audit skill that sits in the same dependency graph. The header doesn't say how it uses this file.

## Notes
- Because the file is committed with identical bytes in two repositories, edit it in lockstep. Otherwise the twins stop being twins.
- Use a raw `permissions` list to pin one rule. Use `role` so a case follows the product when a role changes.
- Every case should read as one sentence. According to the header, a case that needs a paragraph to explain means the model is wrong.
- A `null` caller `id` models a guest, and a `null` `userId` on a row models an unowned row. A caller with no id must not be able to read an order just by "owning nothing".
