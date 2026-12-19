---
source: src/infrastructure/http/controller.ts
generated_at: 2026-12-19T10:59:47.008529+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/controller.ts

## Purpose
Shared helpers for the steps every HTTP controller repeats: validate input, call one service method, branch on the result, and catch errors. The file offers plain helpers instead of a `defineController()` wrapper. A wrapper would add a stack frame pointing at the wrapper instead of the handler. It would push the service result through a generic. It would also hide the `.catch()` call that the `controller-chain-must-catch` rule looks for in the AST.

## Key elements
- `operationName(verb, entity, suffix = '')` builds a handler name from a lower-case verb, the entity with its first letter capitalized, and an optional suffix. For example, `'delete'` and `'account'` give `deleteAccount`. The `suffix` separates operations that would otherwise collide, for example `'Item'` for read-one versus a list's `getX`. The name appears in stack traces, log lines and the generated `docs/modules/` tables.
- `namedHandler(operation, handler)` returns the handler wrapped in a function literal stored under a computed property key, so the function takes `operation` as its name. It avoids `Object.defineProperty`. The return type is cast back to the caller's handler type.
- `ServiceResult<TData>` is `ResponseSuccess<TData> | ResponseReject`, the union a service returns.
- `refused(response, result)` sends the rejection with `rejectResponse` and returns `true` when `result.success` is false. It is a type predicate, so after `if (refused(...)) return;` the result narrows to the success type. It only covers the refusal side, because success handling differs between controllers.
- `catchAs(response, context)` returns an error callback for `.catch(...)`. The callback calls `rejectDatabaseError(response, context, error)`. The literal `.catch(` stays at the call site.
- `parseBody(schema, body, response)` runs `safeParse` on a body or query. It also runs `malformedIdIssues` to find ids that are not this backend's own. On any failure it sends a 422 containing the Zod issues plus the malformed-id issues, then returns `undefined`. On success it returns the data passed through `withStoredIds`, so ids come back in their stored, lower-case spelling.

## Relationships
- Imports `rejectResponse`, `validationErrors` and the `ResponseSuccess`/`ResponseReject` types from `./response`.
- Imports `rejectDatabaseError` from `./errors`. `catchAs` delegates to it.
- Imports `malformedIdIssues` and `withStoredIds` from `./ids`. `parseBody` uses them for id checks and normalization. The path-id counterpart of this rule is `requireId`, which the doc comment says is not in this file.
- Uses the `Request`/`Response` types from Express and `ZodType` from zod.
- The doc comments say the factories under `src/infrastructure/surfaces/` (`create-delete-controller`, `create-item-controller`, `create-list-controller`, `create-restore-controller`, `create-search-controller`, `create-update-controller`) derive handler names from `operationName`. The module controllers under `src/modules/account/controllers/` (`delete-account`, `delete-email-change`, `delete-oauth-link`, `delete-session`) are also neighbors in the graph. The file text does not say how each one uses these helpers.

## Notes
- `parseBody` responds as well as extracts. The caller must return immediately on `undefined` and must not touch the response again: `const body = parseBody(...); if (!body) return;`.
- `refused` is the same: when it returns `true`, the response has already been sent.
- The `.catch(` is deliberately written at each call site and not inside a helper, so the lint rule `controller-chain-must-catch` can still find it.
- The validation 422 puts bad ids under the same `details.field` as other bad fields, so a malformed id never reaches the database as a database error.
