---
source: tests/unit/infrastructure/runtime/provider-registry.test.ts
source_sha256: 1781b118dceb151e2e085a7fe11d451b2056d3153b38124bf3adfc710a810f37
context_sha256: 3e3fa04d7a047119ca20304e1d44e39d0320ac8406aaf6f6065f27ed91979718
generated_at: 2026-12-14T16:30:15.533052+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/provider-registry.test.ts

## Purpose
Unit tests for `requireProvider`, focusing on the error message produced when a selector value (e.g. `NODE_MAIL_TRANSPORT`) is unknown. The tests build their own registries with `createProviderRegistry` rather than using the shared one, because jest registers `log` and `outbox` in the process-wide mail registry, so the "development name that is not registered" branch could not otherwise be reached.

## Key elements
- `DEVELOPMENT` — constant `['log', 'outbox'] as const`, the development-only names passed to `requireProvider`.
- Test: unknown development name on a registry lacking it throws `Unknown NODE_MAIL_TRANSPORT: "log" — \`log\` is a development double; it is loaded only when NODE_ENV=development.`
- Test: any other unknown name (`bogus`) throws `Unknown NODE_MAIL_TRANSPORT: "bogus". Allowed: smtp.`
- Test: when the caller passes no development names, even `log` gets the plain `Allowed: smtp.` message.
- Test: a development name that is registered (`{ smtp: 'real', log: 'double' }`) resolves to its value, `'double'`.

## Relationships
- Imports `createProviderRegistry` and `requireProvider` from `@infrastructure/runtime/provider-registry` (`src/infrastructure/runtime/provider-registry.ts`), the only module under test.

## Notes
- Registries are tiny fixtures (`{ smtp: 'real' }`) with string values standing in for providers.
- The tests assert the exact error text, including the em dash and backticks, so wording changes in the implementation will break them.
