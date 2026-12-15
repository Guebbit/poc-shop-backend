---
source: src/kernel/access/query.ts
source_sha256: 71a21d455c2538826fb9a64db369d258a94139f2e636160301dd6646859e8d19
context_sha256: 9b79593f828fe9a0398efcc73227b7d249dced5fcbd2d9b6ccb20ea5b4c8c92b
generated_at: 2026-12-14T11:19:05.148100+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/access/query.ts

## Purpose
Compiles a caller's CASL rules into the MongoDB filter that answers them, so a read's restriction is generated from the same rules the route guard uses instead of each module hand-writing its own filter fragment. It fails closed: when no rule matches, the filter matches nothing. It is the kernel's only store-specific file besides `src/kernel/outbox.ts`.

## Key elements
- `accessibleFilterFor(caller, subject, action = 'read')` takes an already-resolved `Caller` (or `undefined` for anonymous). It builds an ability with `buildAbility`, compiles it with `accessibleBy(...).ofType(subject)`, rewrites the result with `toStorage`, and simplifies it with `collapse`. Use it for routes that both sessions and API keys reach (`request.caller`).
- `accessibleFilter(context, subject, action = 'read')` is the session-based wrapper. It resolves the caller with `callerForSubject(context, subject)` and delegates to `accessibleFilterFor`.
- `hasAnonymousReadScope(scopeOf, who)` returns true when `JSON.stringify` of the module's scope filter for `who` equals the filter for anonymous. It was built for the HTTP cache middleware's `scopeKey`, so a caller who reads the same rows as a guest can share the guest's cached response.
- `UNSTORED_FIELDS` is a set containing `tenantId`. It lists fields the rules mention that this deployment's collections don't store, and `toStorage` drops them.
- `coerce` holds per-field value coercions. Currently it only maps `userId` to an ObjectId via `ownerObjectId`.
- `ownerObjectId` / `NO_OWNER` convert a string id to an ObjectId. A non-ObjectId id, such as the system actor's `system`, maps to the all-zero ObjectId, which no document has.
- `toStorage` is a recursive rewrite of the compiled query. It handles arrays and `$`-prefixed operator keys, drops unstored fields, and applies `coerce`.
- `collapse` simplifies a top-level `$or`. A branch of `{}` collapses the whole filter to `{}`, and a single branch is unwrapped.

## Relationships
- Uses `buildAbility` from `src/kernel/ability.ts`, and `anonymousCaller`, `callerForSubject`, `PermissionAction` and `PermissionSubject` from `src/kernel/permissions.ts`.
- Uses `isObjectIdString` from `src/infrastructure/persistence/create-repository.ts`.
- Uses `accessibleBy` from `@casl/mongoose` and `Types` from `mongoose`.
- The graph lists `docs/understand/defences/authorization.md` and `docs/understand/defences/data-layer.md` as related docs.
- The listed module files are likely consumers: the notes services (`cover`, `crud`, `transition`), the orders and payments `scope.ts`, and the locales module files. Only the call sites in `scope.ts` and the services would show exact usage, and this file doesn't show them.
- `hasAnonymousReadScope` is documented as built for an HTTP cache middleware's `scopeKey`.

## Notes
- **Spread the result.** `accessibleFilter` returns a fragment to spread into a query. An unrestricted caller gets `{}`, never `undefined`, so "no conditions" is not confused with "no rules".
- **Fail closed.** With no matching rule, CASL's `EMPTY_RESULT_QUERY` matches nothing. Never return a missing filter, which downstream code would read as unrestricted.
- **`UNSTORED_FIELDS` is not the pooled-tenancy switch.** The file says emptying it would scope only a minority of reads. Most collections have no organisation column, most modules never compile a scoped filter, and the webhooks fan-out matches every enabled subscription unconditionally.
- **Why `userId` is coerced.** The owner is an ObjectId in the collection but a string on the caller. Left as a string, the filter silently matches nothing.
- **`collapse` is about legibility.** `{ $or: [{}, { active: true }] }` and `{}` return the same rows, but the shorter one is easier to read in a slow-query log.
- **`hasAnonymousReadScope` compares filters, not rows.** Filter equality is what guarantees the same result set for any row. A role change that widens visibility therefore makes the filters differ with no change to the cache key.
