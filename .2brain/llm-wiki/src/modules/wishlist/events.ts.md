---
source: src/modules/wishlist/events.ts
source_sha256: e4d8e361ffc800af1119dfcf8215e01dc091aa38a52e6f4640014c55be239ff8
context_sha256: 95e97121135c1d4a753c84b9ff07a39bbb49a29e3c71d2ba569e66ff5ed0e008
generated_at: 2026-12-14T15:03:43.991373+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/events.ts

## Purpose
Declares the domain event names the wishlist module emits. The events themselves are documented in `./asyncapi.domain-events.yaml`. This file exports the name as a constant so emitters and listeners use the same spelling.

## Key elements
- `WISHLIST_ITEMS_REMOVED`: the string constant `'wishlist.items_removed'`. It uses `satisfies DomainEventName`, so the compiler checks it against the kernel's event-name type.

## Relationships
- `src/kernel/events.ts`: provides the `DomainEventName` type (imported type-only), which constrains the constant.
- `src/modules/wishlist/service.ts`, `src/modules/wishlist/index.ts` and `src/modules/wishlist/tests/integration/items-removed.test.ts` are graph neighbors. They are likely the consumers of this constant, but the file itself does not show how they use it.

## Notes
- `satisfies` validates the value without widening it, so the constant keeps its literal type `'wishlist.items_removed'`.
- The name must also be a valid `DomainEventName`. The comment points to the AsyncAPI YAML as the source of truth for the event declaration.
