---
source: tests/cross-cutting/cookie-inventory.test.ts
source_sha256: 70e2f164219d92d634335bc5663588e39c95f980be066856c0ac34f0558ec35c
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:24:31.980997+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/cookie-inventory.test.ts

## Purpose
A cross-cutting test that checks the generated cookie inventory (`shared/rules/cookies.generated.yaml`, consumed via `cookies.generated`) agrees with the places that must match it. Currently it covers one check: the session cookie name must equal the `cookieAuth` name in the OpenAPI contract.

## Key elements
- `RootContract` (interface): the minimal shape of `shared/contracts/openapi.root.yaml` that the test reads, which is `components.securitySchemes.cookieAuth.name`.
- `describe('the cookie inventory')` with a single test: parses the root contract YAML and asserts that `cookieData.session.name` equals `contract.components.securitySchemes.cookieAuth.name`.

## Relationships
- `tests/support/paths.ts`: supplies `REPO_ROOT` (imported through the `@tests/paths` alias), used to build the path to the contract file.

## Notes
- The contract file is read from disk at test time with `readFileSync` and parsed with `yaml`, not imported.
- The header comment says the inventory is checked against "the places that must agree with it", but only the `cookieAuth` name check exists in this file.
- `describe`, `it` and `expect` are used as globals and are not imported.
