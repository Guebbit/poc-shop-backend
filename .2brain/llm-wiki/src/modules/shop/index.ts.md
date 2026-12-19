---
source: src/modules/shop/index.ts
source_sha256: 93b8b77b6ed6944ba442f2429535fbe8e0d422db19b97b0be9b69eb396d3fb1f
context_sha256: c12d32f5881ad3bef9233679aa9d670c31d4148c59e0e8c4ef33985245dbffcb
generated_at: 2026-12-19T12:11:55.389868+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/index.ts

## Purpose
Public barrel for the `shop` module. It is the only surface sibling modules may import. The module's domain is its readers, which siblings call instead of reading the config themselves.

## Key elements
- `export * from './service'`: the file's only statement. It re-exports everything `./service` exposes, and that is the module's public API.

## Relationships
The neighbors listed (cart checkout/view services and integration tests, delivery controllers, services, emails and presenter, and `scenarios/tax-rules.ts`) sit on the dependency graph around this barrel. The file itself shows only its re-export from `./service`. It doesn't show which neighbor imports which symbol.

## Notes
- The config slice and the manifest are wiring, so the barrel doesn't publish them. Don't add exports for them.
- Siblings should import from this barrel and not from files inside `shop`.
- The header comment points to `docs/understand/strategic-ddd.md` (the "published language" section) and `docs/modules/shop.md` for background.
