---
source: tests/contract/ownership-contract.test.ts
source_sha256: 3df8f45a3c00200a651f698894e832ef2073674602913d809969beaab2661f6e
context_sha256: a0f721671e3fbe77c89cc2eadacc65fc8146dcc54cfd6393eaf3fb3fea14f1ef
generated_at: 2026-12-14T15:18:19.883174+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/ownership-contract.test.ts

## Purpose
Core half of the ownership sweep (the IDOR row): it checks that another customer's id, sent in a URL or request body, gets the same answer as an id that does not exist. It differs from `authorization-contract.test.ts`, which sweeps role permissions. This file takes a role that can reach a route and aims it at someone else's row. The shop families, notifications included, live in a separate `ownership-shop.contract.test.ts`, so a tier without the shop carries only this core half.

## Key elements
- **Completeness checks.** The first describe block derives every customer-reachable id key from the mounted routes and `openapi.yaml`. It asserts that each key is in exactly one `FAMILIES` list, that no list entry is stale, that no key is listed twice, and that no `*Id`-named request property lacks the `Id` type unless it is in `NOT_AN_ID_BY_NAME`.
- **List checks.** The second describe block derives every customer read with no path id, plus `POST …/search`, and requires each to be registered in `LIST_FAMILIES`. It first asserts that `GET /account/sessions` is found, so the check is not vacuous. It also asserts that every `OWNED_WRITE` entry is still mounted.
- `propertiesOf`, `requestProperties` and `follow` walk the raw OpenAPI bundle. They follow `$ref`s, `allOf`, `oneOf`, `anyOf` and `items`, and they guard against self-referencing schemas. They report each body or query property and whether it is declared as `#/components/schemas/Id`. The raw bundle is used because the resolved walk in `spec-walk.ts` loses the `$ref` name.
- `customerRoutes` holds the mounted routes with an identity guard whose permissions the `customer` caller holds.
- `derive()` builds the key set, in the form `METHOD /path` for routes with path params and `METHOD /path#field` for typed body or query ids. It also collects untyped `*Id` property names.
- `customerLists` holds the customer reads and searches without path ids. It also includes routes guarded by `requireSessionViaCookie`, such as the stream.
- `deployed()` filters list entries to modules present in this checkout (via `isDeployed`).
- `seedCore()` authenticates a victim and an attacker, and takes the victim's first session id from `GET /account/sessions`.
- `coreCases()` builds `OwnedCase`s for `GET` and `DELETE /account/sessions/:sessionId`. Each expects 404, whether the id is foreign or `MISSING_ID`.
- The final describe block ("another customer's login session answers like a missing one") seeds the core data and runs the sweep. It checks that the victim's session handles are unchanged, ignoring `lastUsedAt`. The file shown continues past this point.

## Relationships
- `@tests/owned-ids` (`tests/support/owned-ids.ts`): supplies the lists (`FAMILIES`, `LIST_FAMILIES`, `OWNED_LIST`, `OWNED_PATH`, `OWNED_WRITE`, `NOT_AN_ID_BY_NAME`) that the completeness checks compare against.
- `@tests/ownership-sweep`: provides `judge` and the `OwnedCase` and `Verb` types for the path sweep.
- `@tests/list-sweep`: provides `judgeList`, `judgeWrite`, `reader` and `world`, plus the `ListCase` and `WriteCase` types, for the list and no-id write cases.
- `@tests/contract-routes` and `@tests/routes`: `everyMountedRoute()` and `identityGuardIndex` supply the route inventory and the guard detection.
- `@kernel/ability` (`holds`) and `@tests/callers` (`callerAs`): decide which routes a customer can call.
- `@tests/http` (`api`, `authenticateAs`, `authenticateAsRole`) and `@tests/ids` (`MISSING_ID`): drive requests and supply the non-existent id.
- `@tests/paths` (`isDeployed`): filters the lists to the modules present in this checkout.
- `@tests/spec-walk`: `readSpec` and the `SchemaNode` type give access to the contract.
- `@modules/users/tests/factories` (`userRepository`), `@modules/audit-logs/repository` (`auditLogRepository`) and `node:crypto` (`randomUUID`) are imported. How they are used lies in the part of the file not shown.
- `@tests/contract` and `setupTestDb()` set up the contract test environment and database.

## Notes
- The key format is `METHOD /path` for path ids and `METHOD /path#field` for body or query ids. Module-root paths such as `/users/` are normalized to `/users` by `withoutTrailingSlash`.
- Express-style `:param` paths are converted to `{param}` to look up the OpenAPI spec.
- The lists are never hand-maintained against the routes. The completeness tests fail in both directions, for a missing entry and for a stale one.
- An unregistered customer read fails with a message that says to add it to `OWNED_LIST` (with a case) or `NOT_A_LIST` (with a reason).
