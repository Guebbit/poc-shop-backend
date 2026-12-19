---
source: src/infrastructure/security/hash-token.ts
source_sha256: 97dc735a754103e013376327ede237c149200460f5d3866ff40b2efa3a3a2043
context_sha256: 765d8f6a64d46fb019760f94e1d2a908dbd5376b63f5b8ce5b9861a82f241db7
generated_at: 2026-12-19T11:06:26.237511+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/hash-token.ts

## Purpose
Defines the single digest used to store and look up every credential-like token: session ids, refresh tokens, one-time links and API keys. It has no sibling dependencies (only `node:crypto`), so any module can hash a token without importing another feature module.

## Key elements
- `hashToken(token: string): string` returns the lowercase hex sha256 digest of the plaintext token.

## Relationships
- **Account session code** (`cookie-strategy.ts`, `jwt-strategy.ts`, `jwt.ts`, `listing.ts`) and **account services** (`logout.ts`, `tokens.ts`) are neighbors in the dependency graph. They are consumers that store or look up tokens by digest.
- **Tests** (`src/modules/account/tests/...`, including the unit tests for the cookie and JWT strategies, the integration tests and `factories.ts`) are also graph neighbors. They exercise or seed hashed token values.
- **`docs/understand/security-m2m.md`** is the related documentation for the machine-to-machine security model.

## Notes
- Plain sha256 is deliberate. Every hashed value already has at least 128 bits of entropy (`randomBytes` output or a signed JWT), so there is no low-entropy secret to stretch. A slow hash would only add cost to the request path of every authenticated client.
- Anything that compares an in-memory token to a stored digest must hash it with this function.
- A one-off script that rewrites stored rows must reuse `hashToken` and not reimplement the digest.
- Don't use it for low-entropy secrets such as passwords. Its design assumes high-entropy inputs.
