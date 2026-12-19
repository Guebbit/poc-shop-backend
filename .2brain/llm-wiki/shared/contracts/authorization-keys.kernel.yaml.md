---
source: shared/contracts/authorization-keys.kernel.yaml
<<<<<<< HEAD
generated_at: 2026-12-15T06:02:03.215763+00:00
=======
generated_at: 2026-12-19T06:09:42.290909+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/authorization-keys.kernel.yaml

## Purpose
<<<<<<< HEAD
Declares the authorization keys (rules) and permission sets owned by the `core` module for the `Translation` subject. It makes translating an entity's fields a separately gated permission. A translator can reword content without gaining the ability to change the underlying entity's values.

## Key elements
- **`rules`**: two rules on subject `Translation`, both with `module: core` and `scope: tenant`:
  - `read:Translation` reads an entity's translated fields in the admin shape (every locale at once).
  - `update:Translation` writes an entity's translated fields. It never grants a write on the entity itself.
- **`sets`**: two named bundles, both in `module: core`:
  - `TranslationDisplay` contains `read:Translation`.
  - `TranslationManagement` contains `update:Translation`.

## Relationships
No graph neighbors. The file's comments refer to these things outside it:
- The translation port that the `Translation` keys guard (the comments name it as `kernel/translation.ts`).
- `update:Product`: the key for writing the entity itself, stacked with `update:Translation` on the product write route.
- `Locale`: a separate subject.
- `locales`: a module that is deliberately not the owner of these keys.

## Notes
- `Translation` is its own subject, separate from `Locale` and from the translated entity. A translator writes words for an entity that already has an active locale, and never writes the locale's own row.
- Both keys are unconditional, so `any` is their only reading and there is no narrower one to spell out.
- The keys belong to `core`, not `locales`. Every module that writes translatable content reaches the translation port whether or not `locales` is installed. Removing `locales` removes only its own module and keys, and the ability to gate a rewording must survive that.
- Changing a translation and changing the entity's value are separate permissions. A route needs both keys to do both, so one key alone can't turn a rewording into a repricing.
=======
Declares the authorization keys (rules) and permission sets for the `Translation` subject, owned by the `core` module. It gates reading and writing an entity's translated fields, separately from the entity itself and from `Locale`.

## Key elements
- **Rule `read:Translation`** (module `core`, scope `tenant`): read an entity's translated fields in the admin shape (every locale at once).
- **Rule `update:Translation`** (module `core`, scope `tenant`): write an entity's translated fields. It never grants a write on the entity itself.
- **Set `TranslationDisplay`**: bundles `read:Translation`.
- **Set `TranslationManagement`**: bundles `update:Translation`.

## Relationships
- Sits beside `shared/contracts/authorization-keys.root.yaml` as another authorization-keys contract file. This file's content doesn't show how the two are combined or loaded.

## Notes
- `Translation` is deliberately its own subject. It is separate from `Locale` (a translator writes words for a locale that is already active, never the locale's own row). It is also separate from the translated entity, so a mistranslation can't change a value.
- The rules are unconditional, so `any` is the only reading and no narrower scope is spelled out.
- Ownership is `core`, not `locales`. The comments say the keys guard the port in `kernel/translation.ts`, which every module writing translatable content uses. Removing the `locales` module removes that module's own keys. It must not remove the ability to gate rewording on these keys.
- On the product write route, `update:Translation` and `update:Product` are stacked, so having only one of them can't turn a rewording into a repricing.
>>>>>>> core
