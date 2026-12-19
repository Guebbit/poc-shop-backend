---
source: src/modules/locales/authorization.yaml
source_sha256: 7600abc359fd603040ad05aedb2c79c45a89f3e177bef5884fb90fc39592bca3
context_sha256: 266e53fa846fa9a549d5a37a216c6ea5934f3a7df2977ae8ca8503e468c125b5
generated_at: 2026-12-19T11:34:36.804519+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/authorization.yaml

## Purpose
Declares the permission model for the `locales` module. It defines the individual authorization rules (action on the `Locale` subject) and groups them into named permission sets. These sets can then be assigned to roles elsewhere.

## Key elements
- **`rules`**: five tenant-scoped rules on subject `Locale`, all in module `locales`:
  - `read:Locale` reads active locales and their dictionaries (the storefront view). It carries the condition `active: true`.
  - `display:Locale` reads every locale regardless of publish state, so staff can see draft languages. It has no condition.
  - `create:Locale` adds a locale.
  - `update:Locale` changes a locale or one of its entries.
  - `delete:Locale` removes a locale or one of its entries.
- **`sets`**: named bundles of rules, each referenced as `action:Subject`:
  - `LocaleStorefront` contains `read:Locale`.
  - `LocaleDisplay` contains `display:Locale`.
  - `LocaleManagement` contains `create:Locale`, `update:Locale` and `delete:Locale`.

## Relationships
- `authorization-roles.yaml` is in the same module directory. By its name, it is where roles are defined. Roles would use the sets declared here (`LocaleStorefront`, `LocaleDisplay`, `LocaleManagement`). The content of this file doesn't show that link.
- `openapi.yaml` is the module's API spec. This file doesn't reference it, and the link isn't visible here. The rules and sets presumably correspond to the endpoints it describes.

## Notes
- `read` and `display` are deliberately separate. `read` is limited to active locales through its `active: true` condition. `display` has no condition, so it shows drafts too.
- `LocaleManagement` has no read or display rule, so management access doesn't include viewing. A role that needs both must be given one of the view sets as well.
- Every rule uses `scope: tenant`.
