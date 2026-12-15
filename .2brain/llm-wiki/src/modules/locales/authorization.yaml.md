---
source: src/modules/locales/authorization.yaml
source_sha256: 7600abc359fd603040ad05aedb2c79c45a89f3e177bef5884fb90fc39592bca3
context_sha256: d8329d43de17a0c470a1d9c7e4260670fbef01fca081eb57b262698acb96c88b
generated_at: 2026-12-14T12:51:44.103047+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `locales` module. Each rule is an action on the `Locale` subject, and the sets bundle those rules under names that can be granted together.

## Key elements
- **`rules`**: five tenant-scoped rules on `Locale`, all in module `locales`:
  - `read`: reads active locales and their dictionaries (the storefront view). It carries the condition `active: true`.
  - `display`: reads every locale regardless of publish state, so staff can see a draft language. It has no condition.
  - `create`: adds a locale.
  - `update`: changes a locale or one of its entries.
  - `delete`: removes a locale or one of its entries.
- **`sets`**: named bundles of rules, referenced as `action:Subject`:
  - `LocaleStorefront` contains `read:Locale`.
  - `LocaleDisplay` contains `display:Locale`.
  - `LocaleManagement` contains `create:Locale`, `update:Locale` and `delete:Locale`.

## Relationships
- `src/modules/locales/authorization-roles.yaml` is the neighboring file in the same module. This file defines the rules and sets, and the roles file is its graph neighbor. Nothing in this file shows how the roles file uses them.

## Notes
- `read` is limited to active locales by its condition. `display` is the unconditional variant for drafts.
- `LocaleManagement` has no read access. Create, update and delete are granted without `display` or `read`, so those rules are presumably combined with a read set elsewhere.
- Every rule uses `scope: tenant`.
