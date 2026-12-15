---
source: tests/support/setup.ts
source_sha256: cbe0e2ed1cf9543a5543a16f70187e20cc08ad903c8d20b0deed8dccec7d0bd4
context_sha256: 1868cc8c01012ac4265895639459324967f8adba30e83f89a9517b5f36250294
generated_at: 2026-12-14T16:06:11.119747+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup.ts

## Purpose
Global Jest bootstrap, used as `setupFiles`, so it runs once per worker before any test module is imported. It configures things that modules read at import time (environment, mongoose, i18n, template directories, DNS, test doubles). Setting these in a `beforeAll` would be too late, because modules under test would already have captured the defaults. It deliberately starts no database: Mongo is per-suite via `setupTestDb()`.

## Key elements
This file has no exports. It runs side effects in this order:
- `import './setup-environment'` writes the environment first, so later imports can read it.
- `import '@infrastructure/runtime/mongoose-boot'` loads before any model, because `strictQuery` is read when a schema is built.
- `bootI18n(...)` is called with the `locales` directories found under `MODULES_ROOT`, with `'en'` as the language. It is async, and a rejection is rethrown as `Error('Test setup: the locale dictionaries could not be loaded.', { cause })`. `setupFiles` cannot await, so the failure surfaces as an unhandled rejection that Jest pins on the first test.
- `registerValidationMessages()` installs the app's Zod messages, so tests don't assert on Zod's default English.
- `registerTemplateDirectories(...)` registers the per-module `templates` directories found on disk, so `templateFile()` can resolve names.
- `jest.mock('node:dns/promises', ...)` keeps the real module but stubs `resolve4` to return `93.184.216.34` and `resolve6` to reject with `ENODATA`. No test depends on a real resolver or the network.
- `registerDoubles()` registers the production-absent doubles: the fake payment provider and the mail log/outbox.

## Relationships
- `./setup-environment`: imported first for its side effect.
- `@infrastructure/runtime/mongoose-boot`: imported for its side effect before any model loads.
- `@infrastructure/i18n` (`bootI18n`): loads locale resources for the module `locales` directories.
- `@infrastructure/http/validation-messages` (`registerValidationMessages`): installs the Zod validation messages.
- `@infrastructure/adapters/template-registry` (`registerTemplateDirectories`): registers the module `templates` directories.
- `@scenarios/support/doubles/register` (`registerDoubles`): registers the doubles.
- `@tests/paths` (`MODULES_ROOT`): the root of the module folders that are scanned on disk.

## Notes
- The i18n, validation-message and template wiring mirrors what the application does at boot. The directories are globbed from disk rather than taken from `enabledModules`. Importing the module registry here would load every module before any `jest.mock` could intercept it, which would silently un-mock repositories and services in unrelated suites.
- It imports the `template-registry` leaf module rather than `@infrastructure/adapters/mailer`. The mailer also imports `nodemailer`, so importing it here would make `nodemailer` un-mockable for test files.
- Under Jest, i18next is already up by the time a module-scope `t()` runs, so eagerly-resolved Zod messages work only in tests. Copy that must resolve at parse time is therefore a thunk.
- Per the file's header, `rate-limit.ts` builds its limiters at first import, so it depends on the environment being set before it loads.
- A suite that needs a private or failing DNS answer mocks `node:dns/promises` itself, and the test file's own `jest.mock` wins.
- The doubles' registries hang on `globalThis`, so they survive a module reset in a test. Each double loads its dependencies on its first call, after the test's mocks are in place.
