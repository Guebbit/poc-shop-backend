---
source: tests/unit/infrastructure/adapters/mailer-templates.test.ts
source_sha256: f46d5ef7e7d884b5abb92767ce2b1a28647a4117fd0156c45c77fa03a4fe4998
context_sha256: a58e0cc52527b6bf30f73614798d454abeb661907bc02d80853a1e491312ed01
generated_at: 2026-12-14T16:16:16.453500+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-templates.test.ts

## Purpose
Guards the email template collection for the core's modules (account and api-keys). It registers every enabled module's `templates/` directory the same way `app.ts` does at boot. It then asserts that template names resolve to real files and that every template renders in every supported locale. A wrong template path or a missing translation key would otherwise fail silently, because no type catches it and i18next returns the raw key as a valid string. The shop's half is covered by `mailer-templates-shop.test.ts`.

## Key elements
- **`registerTemplateDirectories(enabledModuleDirectories('templates'))`**: runs at module load, so every case renders against the real collection.
- **`describe('the template collection')`**:
  - Checks that `templatesOf('core')` is non-empty.
  - Checks that selected names (e.g. `api-keys.minted`, `account.deleted`) resolve via `templateFile`.
  - Checks that invalid names (`../etc/passwd`, `a/b`, `a\b`, empty, `.hidden`) throw "not a valid template name".
  - Checks that `constructor` throws "not a registered template".
- **`contentFor(locale)`**: maps each template name to the `EmailContent` produced by its builder in `@modules/account/emails` or `@modules/api-keys/emails`. It uses fixed sample arguments.
- **`throughTheQueue(data)`**: round-trips data through JSON so `undefined` keys vanish, as they do in the real mail queue.
- **`render(name, locale, content?)`**: calls `ejs.renderFile` on `templateFile(name)` with `root: process.cwd()`.
- **`describe('email templates render in every supported locale')`**:
  - Checks that `contentFor('en')` keys equal `templatesOf('core')`.
  - Checks that each builder's `template` field equals its map key.
  - Renders every name in every locale from `listSupportedLocales()`. Each render must contain `<html lang="{locale}"` and no dotted-identifier text between tags.
  - Checks that the `en` and `it` output of `account.reset-confirm` differ.
- **`describe('a name with an apostrophe in a mail')`**: checks that `O'Brien` reaches `content.data.greeting` raw and appears in the HTML as `O&#39;Brien` with no `&amp;#39;`. In other words, it is escaped exactly once, by the template.

## Relationships
- `src/infrastructure/adapters/mailer.ts` provides `registerTemplateDirectories`, `templateFile` and the `EmailContent` type.
- `src/modules.ts` provides `enabledModuleDirectories`, which supplies the template directories.
- `tests/support/mailer-templates.ts` (imported as `@tests/mailer-templates`) provides `templatesOf('core')`, the list of collected template names.
- `src/infrastructure/i18n/index.ts` provides `listSupportedLocales`.
- `src/modules/account/emails.ts` and `src/modules/api-keys/emails.ts` provide the builders that own the translated copy.
- The neighbors `src/infrastructure/adapters/template-registry.ts` and `src/infrastructure/i18n/catalog.ts` are not imported here. They are presumably exercised indirectly through the mailer and i18n.

## Notes
- Adding a template requires adding a builder entry to `contentFor`. The "has copy registered" test fails otherwise, which keeps new templates from shipping without locale coverage.
- The missing-key regex checks for text of the form `a.b.c` between tags. It is a heuristic for raw i18next keys.
- `root: process.cwd()` mirrors `sendTemplatedEmail`, because the layout includes are root-relative.
- Rendering uses EJS directly, so no SMTP transport is involved.
