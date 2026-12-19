---
source: src/infrastructure/adapters/template-registry.ts
source_sha256: 0f750c7cf473270e768482d2442eb1a3a62c7bd993dcb6c5fd5d9776e56ebe67
context_sha256: 10db1a1e63323e4d5d3789581b160e0fdd0deb86312d9e08a1a9b866aac41d0d
generated_at: 2026-12-19T10:58:16.595904+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/template-registry.ts

## Purpose
Resolves an EJS template name (e.g. `<module>.<mail-name>`) to an absolute file path. Each enabled module owns its own templates directory, and this file collects them into one in-memory lookup. It is deliberately a leaf with no `ejs` or `nodemailer` imports. `tests/support/setup.ts` calls it from jest's `setupFiles`, which runs before a test's `jest.mock('nodemailer', …)`. Importing `mailer.ts` there would load the real `nodemailer` and make it impossible to mock.

## Key elements
- `registerTemplateDirectories(directories)` scans each directory for `*.ejs` files. It builds a name → path map, with the name being the filename minus `.ejs`, and replaces the module-level map in one assignment. It throws if two directories declare the same name. It is meant to be called once at boot.
- `templateFile(templateName)` is the single place a name becomes a path, and the single place `.ejs` is written. It validates the name against `/^[\da-z][\d.a-z-]*$/i`, which rejects path separators and so prevents path traversal. It then looks the name up with `Object.hasOwn`, so `constructor` doesn't resolve to an inherited property. It throws if the name is invalid or not registered.
- `registeredTemplateNames()` returns every collected name. Tests use it to render every shipped template.

## Relationships
- `src/app/boot-rendering.ts` calls `registerTemplateDirectories` at boot, next to `bootI18n`. It passes the directories from `enabledModuleDirectories('templates')`.
- `src/infrastructure/adapters/mailer.ts` resolves template names to files with `templateFile`. This includes the inline fallback of `enqueueEmail`.
- `tests/support/setup.ts` registers directories during jest `setupFiles`, which is why this file must stay free of heavy imports.
- `tests/support/mailer-templates.ts`, `tests/unit/infrastructure/adapters/mailer-templates.test.ts`, and `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` exercise the registry. They likely use `registeredTemplateNames()` to render each template.
- `tests/integration/ops-outbox-sweep-job.test.ts` and `docs/understand/email-and-rendering.md` are related by the dependency graph. The doc describes the email and rendering flow.

## Notes
- The template name is the wire format. It travels through RabbitMQ in `EmailJobPayload`, possibly to another process, so it stays a bare filename. Only the on-disk location moved, from one shared directory into the module that owns it. Each module declares its directory through its `AppModule.templates`.
- Every process that builds mail (the app and each scheduled job) boots the full module list through `bootRendering`. Each therefore collects an identical map.
- The map is module-level state. Calling `registerTemplateDirectories` again replaces it, and `templateFile` throws if it is called before registration.
- The error messages are prefixed `[templates]`.
