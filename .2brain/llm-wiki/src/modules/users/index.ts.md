---
source: src/modules/users/index.ts
generated_at: 2026-12-19T12:22:22.040672+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/index.ts

## Purpose
Public barrel for the `users` module. It is the only surface sibling modules may import from. The module doc says it is wider than most barrels because `account` is the `users` end of a domain-primitives relationship in the repo. `account` authenticates and co-administers the same document that `users` owns.

## Key elements
- `export * from './services'`: re-exports the module's services, including `userService`, which is how siblings reach the module.
- `export * from './events'`: re-exports the module's events.
- `export type * from './model'`: re-exports only the types from the model. The doc calls these the schema's Zod twin. No runtime values are exported from the model.

## Relationships
- `src/modules/account/*` (controllers, services, `emails.ts`, `module.ts`) are the sibling consumers in the graph. They import through this barrel. These include login, 2FA login, OAuth callback, logout, password reset, email change, account deletion and export-job.

## Notes
- `userRepository` and the model's runtime are deliberately not exported. Siblings must go through `userService`.
- `userModel` is not exported, because nothing outside the module calls it.
- The module doc says `account`'s own steps sit behind `friends/account.ts`, which this barrel does not publish.
- The file's doc comments point to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/users.md#the-doors-a-sibling-module-may-use`.
