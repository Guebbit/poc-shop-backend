---
source: shared/rules/authorization-roles.root.yaml
source_sha256: 576bc37adc4983ea306008a35c75388cc5e658ac874ba38fb067eee1f044d97b
context_sha256: d02df711f5460b398885d7272ba1e16895c58a02d9b3d3c61b3fd0b26b86c7c5
generated_at: 2026-12-14T10:39:07.946725+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/authorization-roles.root.yaml

## Purpose

The hand-written root of the role model: it declares the preset staff and platform roles every installation starts with, plus the `audience` roles (`guest`, `unverified`, `customer`) that describe what a request is before any staff role is added. Modules extend it from their own `authorization-roles.yaml` (roles, grants, descriptions), and `npm run regenerate` merges everything into `shared/rules/authorization-roles.generated.yaml`. That generated file is committed byte-identical in the Node and PHP/Laravel backends, and both seeders read it. This keeps the two backends producing the same installation, not just agreeing on rules.

## Key elements

- `version: 1`: schema version.
- `roles:` list of stored roles. Each has `name`, `scope`, `title`, `description` and `sets` (the permission sets it grants, listed by name):
  - `manager`, `editor`: tenant scope. Both list `TranslationDisplay` and `TranslationManagement`.
  - `support`, `moderator`: tenant scope with empty `sets`. They are described as touching accounts with no staff role only, and never a credential.
  - `admin`: tenant scope. Its `sets` list is anchored as `&admin_sets`. It is described as unrestricted within its own scope and says nothing about the platform.
  - `system`: tenant scope with `assignable: false`. Its `sets` reuse `*admin_sets` through a YAML alias. It is the principal for background and scheduled work.
  - `operator`: platform scope with empty `sets`. It is not a super-admin and reads no one's data.
- `audience:` map of computed roles (`guest`, `unverified`, `customer`), each with `title`, `description` and `sets` (all currently empty). They are never stored or granted.

## Relationships

- `shared/rules/authorization-roles.generated.yaml`: the merged output built from this root plus module-level role declarations. It is flat, with no inheritance. This file is the source and should be edited, not the generated one.

## Notes

- A staff role is only a list of permission sets, with no level or rank. A person holds at most one stored role per scope. Protecting people is handled by the `assign:Role` rule (the `RoleManagement` set), not by role ranking.
- A caller's effective rules are the audience's sets plus the staff role's sets. Every signed-in account is also a customer, so a staff role only adds rules. API keys get the `guest` rules plus what they were minted with, never their minter's audience.
- There are no wildcards. Every set is listed by name, `admin` included. Whether a rule covers own rows or all rows comes from the rule's action (`read:Note` is own rows, `display:Note` is every row).
- `admin_sets` is a YAML alias, so `system` and `admin` cannot drift apart.
- The `system` audit label comes from the caller's ID being the literal string `system`, not from holding this role. For that reason the role is non-assignable.
- Audience roles are written out in full rather than expressed as inheritance, so the PHP side needs no inheritance rule.
- Deployments may edit these roles after seeding. They are a starting point, not a schema.
- Apart from `admin`, the roles are demo personas, so the demo exercises the permission model.
- The header comments point to related files outside this file's graph neighbors (the keys and cases rule files, the cross-cutting authorization test, and the kernel permissions module) for the rules, sets, and audience and system-caller logic.
