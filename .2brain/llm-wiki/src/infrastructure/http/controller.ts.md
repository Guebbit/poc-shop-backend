---
source: src/infrastructure/http/controller.ts
generated_at: 2026-12-14T10:56:38.907420+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/controller.ts

## Purpose
Shared helpers for Express controllers. Every controller repeats the same steps: read input, validate, call one service method, branch on the result, and catch errors. This file implements those steps as plain helper functions instead of a `defineController()` wrapper. A wrapper would add a stack frame, force the service result through a generic, and hide the `.catch()` call that the `controller-chain-must-catch` rule looks for in the AST.

## Key elements
- `operationName(verb, entity, suffix?)`: builds a handler name from a lower-case verb, the entity with its first letter capitalized, and an optional suffix (for example, `'get'` and `'item'` give `getItem`). The name appears in stack traces, log lines and the generated `docs/modules/` tables.
- `namedHandler(operation, handler)`: returns a forwarding function whose `.name` is `operation`. It uses a computed property key, so it needs no `Object.defineProperty`. The result is typed as the original handler type.
- `ServiceResult<TData>`: type alias for `ResponseSuccess<TData> | ResponseReject`.
- `refused(response, result)`: if the service result failed, sends the rejection via `rejectResponse` and returns `true`. It is a type predicate, so after `if (refused(...)) return;` the result narrows to the success type. It handles only the refusal path, because success handling differs between controllers.
- `catchAs(response, context)`: returns an `(error) => void` callback that calls `rejectDatabaseError`. The literal `.catch(` stays at the call site.
- `parseBody(schema, body, response)`: parses a body or query with a Zod schema.
  - On failure it sends a 422 and returns `undefined`. The caller must then return without touching the response again.
  - It merges Zod validation errors with `malformedIdIssues` for id fields that are not this backend's own ids. They share one 422 and the same `details.field`.
  - On success it returns the data passed through `withStoredIds`, so ids come back in their stored lower-case spelling.

## Relationships
- `./response` (`src/infrastructure/http/response.ts`): supplies `rejectResponse`, `validationErrors`, `ResponseSuccess` and `ResponseReject`.
- `./errors` (`src/infrastructure/http/errors.ts`): supplies `rejectDatabaseError`, which `catchAs` calls.
- `./ids` (`src/infrastructure/http/ids.ts`): supplies `malformedIdIssues` and `withStoredIds`, used by `parseBody`. The comments say the path-id half of the id rule is `requireId`.
- The `src/infrastructure/surfaces/create-*-controller.ts` factories (delete, item, list, restore, search, update): per the comments, they derive handler names from `operationName`.
- The account `delete-*` controllers and `src/app/config-routes.ts`: they are neighbors in the dependency graph, but their use of these helpers is not visible in this file.

## Notes
- `parseBody` both extracts and responds. Always write `const body = parseBody(...); if (!body) return;`.
- Keep the `.catch(...)` visible in each controller, passing `catchAs(...)` to it. Hiding it would break the `controller-chain-must-catch` check.
- The `as THandler` cast inside `namedHandler` is needed because the compiler only sees the generic constraint, not the caller's narrower handler type.
