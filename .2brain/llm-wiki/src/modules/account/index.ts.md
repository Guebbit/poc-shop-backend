---
source: src/modules/account/index.ts
source_sha256: 721ae58be133c17c00812b66e03ba1673e93076d4b8444d97002344e94d1cc3f
context_sha256: 62031af8c581dbd4a5cf3e8ec818ec119d6c9efcc7fe63ee69e830d9293b5946
generated_at: 2026-12-14T11:30:54.745539+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/index.ts

## Purpose
Public barrel for the account module. It is the only surface a sibling module may import from account, which enforces the module boundary described in the linked DDD docs.

## Key elements
- `export * from './services'`: re-exports the service layer.
- `export * from './domain'`: re-exports the domain layer.
- `export * from './emails'`: re-exports the account emails.
- `export * from './events'`: re-exports the account events.
- `export type * from './model'`: re-exports the model as types only, so no runtime values are published.

## Relationships
- Re-exports `src/modules/account/domain/index.ts`, `src/modules/account/emails.ts`, `src/modules/account/events.ts`, `src/modules/account/model.ts` (types only) and `src/modules/account/services/index.ts`.
- Other modules (`api-keys`, `orders`, `tasks`, `zammad`, per the neighbor list) are the consumers, and they should reach account through this barrel. The file doesn't show which symbols each one uses.

## Notes
- Some things are deliberately not published:
  - The token surface of `session/`. Every request goes through `src/kernel/authentication.ts` instead.
  - `oauth/` and `two-factor/`. These are reached only through `accountService` and `twoFactorService`.
  - The export build (`services/export*.ts`), because it reaches every sibling's data.
- Adding a new export here widens the public API for every sibling module, so do it deliberately.
- See `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/account.md#its-neighbourhood`.
