---
source: src/infrastructure/http/controller.ts
generated_at: 2026-12-15T06:04:32.763121+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/controller.ts

## Purpose
Shared helpers for the steps every Express controller repeats: read input, validate it, call one service method, branch on the result, and catch errors. They are plain helpers, not a `defineController()` wrapper. A wrapper would add a stack frame pointing at the wrapper instead of the handler. It would also push the service result through a generic and hide the `.catch()` call that the `controller-chain-must-catch` rule looks for in the AST.

## Key elements
- `operationName(verb, entity, suffix?)` builds a handler name from the verb, the entity with its first letter upper-cased, and an optional suffix. For example, `'get'`, `'user'` and `'Item'` give `getUserItem`. The suffix separates an operation from another on the same entity. Controller factories use it, so names are consistent in stack traces, log lines and the generated `docs/modules/` tables.
- `namedHandler(operation, handler)` returns a forwarding function whose `name` is `operation`. It uses a computed property key, so no `Object.defineProperty` is needed. The return type stays the same as the handler's own type.
- `ServiceResult<TData>` is the type `ResponseSuccess<TData> | ResponseReject`, the union a service returns.
- `refused(response, result)` sends the rejection if the service refused and returns `true`. It is a type predicate, so after `if (refused(...)) return;` the result is narrowed to the success shape. It covers only the refusal side. Success handling differs too much between controllers to share.
- `catchAs(response, context)` returns an `(error) => void` callback for `.catch(...)`. It delegates to `rejectDatabaseError(response, context, error)`. The literal `.catch(` stays at the call site.
- `parseBody(schema, body, response)` runs `safeParse` against a generated Zod schema.
  - On failure it sends a 422 and returns `undefined`.
  - It also rejects id fields the schema declares that are not this backend's own id format. These go in the same 422 under the same `details.field`.
  - On success it returns the data with ids converted to their stored, lower-case form.

## Relationships
- `src/infrastructure/http/response.ts` supplies `rejectResponse`, `validationErrors` and the `ResponseSuccess`/`ResponseReject` types.
- `src/infrastructure/http/errors.ts` supplies `rejectDatabaseError`, which `catchAs` uses.
- `src/infrastructure/http/ids.ts` supplies `malformedIdIssues` and `withStoredIds`, which `parseBody` uses for id checking and normalization.
- The controller factories in `src/infrastructure/surfaces/` (`create-delete-controller.ts`, `create-item-controller.ts`, `create-list-controller.ts`, `create-restore-controller.ts`, `create-search-controller.ts`, `create-update-controller.ts`) are the intended consumers of `operationName`. The account controllers (`delete-account`, `delete-session`, and so on) are likely callers of these helpers too, but the file does not show that.

## Notes
- `parseBody` both extracts and responds. Callers must return immediately when it gives `undefined` and must not touch the response again: `const body = parseBody(...); if (!body) return;`.
- The path-id counterpart of the id rule is `requireId`, which is not defined in this file.
- `./response` is imported directly because it is a sibling file, not a module, so the rule against `@infrastructure` reaching into `@modules` does not apply.
