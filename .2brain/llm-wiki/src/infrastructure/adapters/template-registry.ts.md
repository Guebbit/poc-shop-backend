---
source: src/infrastructure/adapters/template-registry.ts
source_sha256: 0f750c7cf473270e768482d2442eb1a3a62c7bd993dcb6c5fd5d9776e56ebe67
context_sha256: 62d8d8f2884834c6d6da142f50c8a4af59f858e1df2bf2d940abd478c61b4d15
generated_at: 2026-12-14T10:53:23.320862+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/template-registry.ts

## Purpose
Resolves an EJS template name (`<module>.<mail-name>`) to an absolute file path. It was split out of `mailer.ts` deliberately and has no `ejs` or `nodemailer` imports. `tests/support/setup.ts` calls it from jest's `setupFiles`, which runs before a test file's `jest.mock('nodemailer', …)` is hoisted. Importing `mailer.ts` there would load the real `nodemailer` and make it un-mockable.

## Key elements
- `registerTemplateDirectories(directories)` scans each directory for `*.ejs` files and builds a name → absolute path map, with the name taken without the `.ejs` extension. It replaces the module-level map on each call. It throws if two directories declare the same template name.
- `templateFile(templateName)` returns the registered path for a name. It throws if the name fails the `TEMPLATE_NAME` regex, or if the name was never registered.
- `registeredTemplateNames()` returns every registered name. Tests use it to render each shipped template.
- `TEMPLATE_NAME` (private) is `/^[\da-z][\d.a-z-]*$/i`. It allows letters, digits, dots and dashes, and no path separators, so a name cannot escape its directory.

## Relationships
- `src/app/boot-rendering.ts` calls `registerTemplateDirectories` once at boot, beside `bootI18n`. The directories come from each enabled module's manifest.
- `src/infrastructure/adapters/mailer.ts` is the consumer. It resolves names through `templateFile`, and this is the only place `.ejs` is appended.
- `tests/support/setup.ts` registers the directories in jest `setupFiles`.
- `tests/support/mailer-templates.ts`, `tests/unit/infrastructure/adapters/mailer-templates.test.ts`, `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` and `tests/integration/ops-outbox-sweep-job.test.ts` are test-side users of the registry, for example via `registeredTemplateNames`.

## Notes
- The template name is the wire format: it travels through RabbitMQ in `EmailJobPayload` to a consumer that may be another process. Only the on-disk location moved, from one shared directory into the owning module.
- Every process that builds mail (the app and each scheduled job) boots the full module list through `bootRendering`. Each one therefore collects an identical map. The inline fallback of `enqueueEmail` renders in the sending process and needs the map too.
- Lookups use `Object.hasOwn`, so names like `constructor` do not resolve to `Object` prototype members.
- The registry is mutable module state. A call to `templateFile` before registration throws "not a registered template".
