---
source: src/modules/users/index.ts
source_sha256: 0b9f4f560c2c8a2217e2db98e7370c4af885adf1a31f18ca776ee89363c29212
context_sha256: 1903883c160c52e098aa434b2750d35509986c97f70f22cef71ccec6c8cac9ff
generated_at: 2026-12-15T06:32:31.738848+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/index.ts

## Purpose
Public barrel for the `users` module. It is documented as the only surface a sibling module may import. It is wider than most barrels because `account` is the `users` end of the one domain-primitives relationship in the repo. `account` authenticates and co-administers the same document that `users` owns.

## Key elements
- `export * from './services'`: re-exports the service layer, including `userService`. Sibling modules are meant to go through `userService`.
- `export * from './events'`: re-exports the module's events.
- `export type * from './model'`: type-only re-export of the schema's Zod twin. No model runtime is exposed.

## Relationships
- The listed neighbors are all in `src/modules/account` (controllers, services, emails, module). The file's own doc comment names `account` as the sibling with the widest access.
- The doc comment says `account`'s own steps sit behind a separate file that this barrel does not publish.

## Notes
- `userRepository` and the model's runtime stay inside the module even though the barrel is wide.
- `userModel` is deliberately not exported, because nothing outside the module calls it.
- The file has no logic of its own. Changing what it re-exports changes what other modules can depend on.
