---
source: tests/cross-cutting/api-key-authentication.test.ts
source_sha256: 5862babf33c2ab91d754402ca45e61effa32df279a1f18fd4e678ce3ee931bd6
context_sha256: 92ba707f76353bf294a677b27b456f06cb426bf032de3e4719e1e4a4722327da
generated_at: 2026-12-14T15:21:52.625040+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/api-key-authentication.test.ts

## Purpose
Verifies that an `sk_...` API-key credential can reach the routes built to accept one, and only those, over the real mounted Express chain. It covers the identity guard that sits between credential resolution (`getAuth`) and permission checking (`requirePermission`), which other suites only test in isolation. A second half statically enforces that no module's router file mounts both identity guards.

## Key elements
- **`describe('an api key over the real chain')`**: request-level tests using a real credential:
  - `GET /users` with a `read:User` key returns 200.
  - The same request carries `RateLimit-Policy` containing `"api-key";`, showing the key's own rate-limit budget applied.
  - `GET /webhooks/subscriptions` with that key returns 403 (authenticated, but lacks the permission).
  - Caller-subject routes `/cart`, `/account/sessions` and `/account` return 401, never 500. These cases are filtered by `isDeployed(owner)`.
  - An unknown `sk_` key returns 401 on `/users`.
  - An unknown `sk_` key on the public route `/account/oauth/not-a-provider` returns 401 with `WWW-Authenticate: Bearer error="invalid_token"` (RFC 6750).
  - A non-`sk_` expired session bearer on that same public route still gets 404, i.e. it is served as anonymous.
  - `POST /api-keys` with a credential returns 401, so a credential cannot mint credentials.
- **`codeOf(file)`**: reads a file and drops lines starting with `*`, `//` or `/*`, so guard names that appear only in explanatory comments are not counted as mounts.
- **`describe('the guard split')`**: scans every `MODULES_ROOT/<name>/routes.ts` that exists. For each, it asserts that the code does not reference both `isAuth` and `isAuthOrCredential`, using word-boundary regexes.

## Relationships
- `tests/support/http.ts`: provides `api()`, the HTTP client used for all requests.
- `tests/support/credentials.ts`: provides `credentialHolding(permissions)`, which yields a real `sk_` secret holding the given keys.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module load to prepare the test database.
- `tests/support/paths.ts`: provides `isDeployed(module)`, used to skip routes of modules that are not deployed, and `MODULES_ROOT`, the directory scanned for the per-module router files.
- `tests/support/api.ts`: listed as a graph neighbor, but the file does not import it directly.

## Notes
- The guard-split check is source-text based on purpose: it tests how modules are written, which request-level tests cannot cover for routes nobody remembered to add.
- Comment stripping is line-based, so it only skips lines that begin with a comment marker. Trailing inline comments are still scanned.
- The `/api-keys` refusal is a deliberate design decision, not a result of the mechanical rule about controllers reading the auth context. The `create:ApiKey` permission itself cannot be minted (step-up), so the test key holds `read:WebhookSubscription` instead.
- The complementary rule, that no controller behind `isAuthOrCredential` reads `request.authContext`, is checked in a separate cross-cutting test (`authenticated-controllers.test.ts`) per route rather than per file.
- Public-route tests use a core route (`/account/oauth/...`) so they hold even if the shop module is removed.
- See `docs/understand/security.md#machine-to-machine-credentials` for background.
