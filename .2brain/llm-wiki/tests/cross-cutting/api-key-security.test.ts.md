---
source: tests/cross-cutting/api-key-security.test.ts
source_sha256: 428fc06d10c2aeb0f39ac9afc675d062048c5e10d4cb318d2965ea65efc4a633
context_sha256: 0a4f3c0cb9100f5356fc03140fd4505cf9291c3f1f7b16ca4845bc73eeca6091
generated_at: 2026-12-14T15:22:06.346446+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/api-key-security.test.ts

## Purpose
A contract test that checks the OpenAPI spec lists `apiKeyAuth` in an operation's `security` exactly when the mounted route would admit an API key. The expectation is derived from the mounted routers, so a route that gains or loses the guard fails here until the spec is updated.

## Key elements
- `Security`: type alias for an operation's security requirements (an array of scheme-to-scopes records).
- `KEY_AWARE_OPTIONAL_READS`: hand-maintained set of operations that mount no identity guard (`getAuth` only) but still give a key a wider view. It holds the `products` reads and the inventory availability reads, each included only if `isDeployed(...)` returns true for that module.
- `specSecurity()`: reads and parses `openapi.yaml` from `REPO_ROOT` and returns a `Map` of `"METHOD /spec/{path}"` to that operation's `security`. It covers get, post, put, patch and delete.
- `listsApiKey(security)`: true if any requirement includes `apiKeyAuth`.
- `mounted`: every route from `everyMountedRoute()` that has a spec operation. Express-style `:param` is rewritten to `{param}` and the trailing slash is stripped, to match the spec's spelling.
- Test suite `apiKeyAuth in the contract matches the routes that admit a key`:
  - Sanity test: more than 100 mounted operations and more than 20 operations that list `apiKeyAuth`, so the comparison can't pass on two empty lists.
  - Per-operation `it.each`: a route admits a key if its guards include `isAuthOrCredential` and none of its permissions has a `stepUp` rule. The spec's `listsApiKey` must equal `admitsKey || KEY_AWARE_OPTIONAL_READS.has(operation)`.
  - Canary test: every hand-listed optional read must be optional in the spec (an empty requirement `{}`). Among the spec's optional operations, those that list `apiKeyAuth` must equal the hand list exactly, so the check holds in both directions.

## Relationships
- `src/kernel/permissions.ts`: provides `findRule` and `ruleId`. They look up each route's permission rule to see whether it has `stepUp`, which keys can't satisfy.
- `tests/support/contract-routes.ts`: provides `everyMountedRoute()`, the route table with each route's `method`, `path`, `guards` and `permissions`.
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate the spec file, and `isDeployed`, used to gate the optional-read list.

## Notes
- Operations with step-up permissions (the four `users` deletes) are deliberately not offered to API keys, because a key can't re-authenticate.
- The optional reads can't be detected from guards, so adding a new key-aware anonymous read means updating `KEY_AWARE_OPTIONAL_READS` by hand. The canary fails if the list and spec disagree.
- Operations missing from the spec are skipped, not failed.
- The header links to `docs/understand/security.md#machine-to-machine-credentials`.
