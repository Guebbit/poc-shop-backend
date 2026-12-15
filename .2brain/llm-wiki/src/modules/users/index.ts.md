---
source: src/modules/users/index.ts
generated_at: 2026-12-14T14:35:33.359106+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/index.ts

## Purpose

Public barrel for the `users` module and the only surface sibling modules may import. It re-exports the module's services, events, and model types, while keeping the repository and the model's runtime internal.

## Key elements

- `export * from './services'`: publishes the module's services, including `userService`, which siblings use to reach the user document.
- `export * from './events'`: publishes the module's events.
- `export type * from './model'`: re-exports only the types of the model (the schema's Zod twin), with no runtime values.

## Relationships

- The `account` module's files (controllers, services, `emails.ts`, `module.ts`) are neighbors. The header comment says `account` is the `users` end of the repo's one domain-primitives relationship: it authenticates and co-administers the same document `users` owns. That is why this barrel is wider than most.

## Notes

- `userRepository` and the model's runtime are deliberately not exported. Siblings must go through `userService`.
- `userModel` is intentionally unexported, since nothing outside the module calls it.
- The header notes that `account`'s own steps sit behind `friends/account.ts`, which this barrel does not publish.
- The header links to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/users.md#the-doors-a-sibling-module-may-use`.
