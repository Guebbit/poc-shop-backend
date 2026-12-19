---
source: src/modules/account/index.ts
source_sha256: 721ae58be133c17c00812b66e03ba1673e93076d4b8444d97002344e94d1cc3f
context_sha256: 1b59a35e55bccc4bec5659393cc181afa6527f19edf028d20c45fabfb02c9ddb
generated_at: 2026-12-19T11:13:14.176625+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/index.ts

## Purpose
Public barrel for the `account` module. It is the only surface sibling modules may import from. It re-exports the module's published services, domain, emails, events and model types, and deliberately leaves everything else unpublished.

## Key elements
- `export * from './services'`: published service layer (the doc comment names `accountService` and `twoFactorService`).
- `export * from './domain'`: domain exports.
- `export * from './emails'`: account email exports.
- `export * from './events'`: account event exports.
- `export type * from './model'`: model exported as types only, with no runtime values.

## Relationships
- Re-exports from `src/modules/account/services/index.ts`, `src/modules/account/domain/index.ts`, `src/modules/account/emails.ts`, `src/modules/account/events.ts` and `src/modules/account/model.ts`.
- The neighbor list includes `src/modules/account-tasks/module.ts`, `src/modules/api-keys/emails.ts`, `src/modules/api-keys/module.ts`, `src/modules/orders/services/place.ts`, `src/modules/zammad/services/erase-job.ts` and the api-keys and zammad integration tests (`src/modules/api-keys/tests/integration/api-keys.test.ts`, `src/modules/api-keys/tests/integration/outcomes.test.ts`, `src/modules/zammad/tests/integration/erase-job.test.ts`). They are linked to this file through the dependency graph. The file content doesn't show how they use it. Per the barrel rule, they should reach `account` only through this file.

## Notes
- Intentionally not published:
  - `session/`'s token surface. Every request goes through `src/kernel/authentication.ts`.
  - `oauth/` and `two-factor/`. They are reached only through `accountService` and `twoFactorService`.
  - The export build (`services/export*.ts`), because it reaches every sibling's data.
- Anything added to the barrel becomes visible to all sibling modules, so check it against these exclusions.
- Rationale is documented in `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/account.md#its-neighbourhood`.
