---
source: src/modules/webhooks/index.ts
source_sha256: e66c7ae21803e2c1d5d112f4711f58d7f6a9655199d853ac8800d229882bcd41
context_sha256: 209212f5610cacebc363c8c3fdd71676237ebc3dbc925f81c817f52363cbc006
generated_at: 2026-12-14T14:52:57.495024+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/index.ts

## Purpose
Public barrel for the webhooks module. It is documented as the only surface a sibling module may import, so it re-exports the module's services, domain, events, and model types. Importing it has no side effects.

## Key elements
- `export * from './services'`: re-exports the service layer.
- `export * from './domain'`: re-exports the domain layer.
- `export * from './events'`: re-exports the module's events.
- `export type * from './model'`: re-exports model types only, with no runtime values.

## Relationships
- `src/modules/webhooks/services/index.ts`, `src/modules/webhooks/domain/index.ts`, `src/modules/webhooks/events.ts`, and `src/modules/webhooks/model.ts` are the four sources this barrel re-exports.
- `src/modules/notifications/module.ts` is a graph neighbor, but it is not the webhooks module's own manifest. The header comment says the webhooks `module.ts` declares the domain-event subscription and the queue consumer on its own manifest entry, and neither runs at import time. That file is not re-exported here.
- `src/modules/notifications/tests/integration/staff.test.ts` is also a graph neighbor. The file itself does not show what either notifications file uses. Given the barrel rule, they should reach webhooks only through this file.

## Notes
- `secrets.ts` is deliberately not exported. Signing and encrypting a delivery secret is internal to the module, and siblings should not call it.
- The model is exported with `export type *`, so siblings get the types but no runtime model values.
- The header points to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the barrel convention.
