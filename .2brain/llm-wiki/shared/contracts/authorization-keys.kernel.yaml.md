---
source: shared/contracts/authorization-keys.kernel.yaml
generated_at: 2026-12-14T10:37:04.239276+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/authorization-keys.kernel.yaml

## Purpose
Declares the authorization keys (rules) and permission sets owned by the `core` module for the `Translation` subject. It lets any module that writes translatable content gate rewording behind a dedicated key, independent of whether the `locales` module is installed.

## Key elements
- **`rules`**: two tenant-scoped rules, both `module: core`, on subject `Translation`:
  - `read:Translation` — read an entity's translated fields in the admin shape (every locale at once).
  - `update:Translation` — write an entity's translated fields. It never grants a write on the entity itself (that is `update:Product`).
- **`sets`**: two `core` permission sets bundling those rules:
  - `TranslationDisplay` — contains `read:Translation`.
  - `TranslationManagement` — contains `update:Translation`.

## Relationships
No graph neighbors; no dependency edges are visible for this file.

## Notes
- `Translation` is its own subject, separate from `Locale` (a translator writes words for an already-active locale, not the locale row) and from the translated entity. This keeps a mistranslation from becoming a changed value.
- The keys are unconditional, so `any` is the only reading and no narrower one is declared.
- Comments say the keys guard the port in `kernel/translation.ts` and are owned by `core`, not `locales`, so removing `locales` removes its own module and keys but not the ability to gate rewording.
- On the product write route, `update:Translation` and `update:Product` are stacked, so neither alone can turn a rewording into a repricing.
