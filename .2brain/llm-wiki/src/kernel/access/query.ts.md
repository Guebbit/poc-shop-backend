---
source: src/kernel/access/query.ts
source_sha256: 71a21d455c2538826fb9a64db369d258a94139f2e636160301dd6646859e8d19
context_sha256: 624942882e2b794e321a9f909cdc1c53b7e03e1c5a6e30d9e4e9e16e2a99474a
generated_at: 2026-12-19T11:07:20.595879+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/access/query.ts

## Purpose
Compiles a caller's CASL rules into the MongoDB filter that restricts a read. The route guard and the query read the same rules through `@casl/mongoose`, so modules don't hand-write their own restriction fragments. When no rule matches, the result is a filter that matches nothing, not a missing filter. It is the kernel's one Mongo-specific file besides `src/kernel/outbox.ts`.

## Key elements
- **`accessibleFilter(context, subject, action = 'read')`**: takes a session (`AuthContext`) or `undefined` for anonymous. It resolves the caller with `callerForSubject` and delegates to `accessibleFilterFor`. Its result is a fragment to spread into a query, for example `{ ...accessibleFilter(ctx, 'Note'), status: 'published' }`. An unrestricted caller gets `{}`, never `undefined`.
- **`accessibleFilterFor(caller, subject, action = 'read')`**: takes an already-resolved `Caller`, or `undefined` for anonymous. It is the entry point for routes that both sessions and API keys reach, since `request.caller` is set for either. It builds the ability with `buildAbility`, runs `accessibleBy(...).ofType(subject)`, rewrites the result with `toStorage`, and simplifies it with `collapse`.
- **`hasAnonymousReadScope(scopeOf, who)`**: returns true when `JSON.stringify(scopeOf(who))` equals `JSON.stringify(scopeOf(undefined))`. It compares compiled filters rather than probing rows. The doc comment says it was built for `src/infrastructure/http/middlewares/cache.ts`'s `scopeKey`, so that a caller who reads the same rows as a guest can share the guest's cached response.
- **`toStorage`** (internal): recursively rewrites CASL's compiled conditions into the stored shape. It drops fields in `UNSTORED_FIELDS` (only `tenantId`), recurses into `$`-prefixed keys such as `$or`/`$and`, and applies `coerce`.
- **`coerce`** (internal): turns a string `userId` into an `ObjectId`.
- **`ownerObjectId` / `NO_OWNER`** (internal): a non-ObjectId id maps to the all-zero ObjectId, which no document has. That caller matches nothing of their own, with no thrown cast and no widened filter.
- **`collapse`** (internal): if any `$or` branch is `{}`, the whole filter becomes `{}`. A one-branch `$or` is unwrapped to that branch.

## Relationships
- **`@kernel/ability`**: `buildAbility` produces the ability that gets compiled.
- **`@kernel/permissions`**: supplies `anonymousCaller`, `callerForSubject`, and the `PermissionAction` and `PermissionSubject` types.
- **`@infrastructure/persistence/create-repository`**: supplies `isObjectIdString`, used when coercing owner ids.
- **Module services and routes** (the notes, orders, payments and locales services, plus the locales and products routes) are listed as graph neighbors. They are the callers this file serves. The orders and payments `scope.ts` files and the notes services are presumably among them, but the file itself doesn't show which functions they call.
- **`docs/understand/layers.md`**: referenced by `@see` for the tier stack.

## Notes
- **Fail closed everywhere:** a missing rule compiles to CASL's `EMPTY_RESULT_QUERY`. A non-ObjectId owner matches no row. A string `userId` is coerced because left as a string it would silently match nothing.
- **`tenantId` is stripped on purpose.** The model is tenant-aware but this deployment's collections aren't partitioned, so compiling `tenantId` into a query would lock everyone out. Per the comment, emptying `UNSTORED_FIELDS` would **not** make a deployment pooled. Most collections have no organisation column, most modules never compile a scoped filter, and the webhooks fan-out matches every enabled subscription unconditionally.
- **Spread the result, don't use it as a whole query.** `collapse` exists for readability in slow-query logs. `{ $or: [{}, { active: true }] }` and `{}` return the same rows.
