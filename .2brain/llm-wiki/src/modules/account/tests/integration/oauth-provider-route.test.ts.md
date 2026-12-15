---
source: src/modules/account/tests/integration/oauth-provider-route.test.ts
source_sha256: 46efc54c0b7cc47bfc4b1675bc1b310188b8c11a410e1343d47a9fb4871a4967
context_sha256: 9168a43fc8480cdf22d81bf6c5037a7f4ffc9cde5565bffdacf0cfad31062364
generated_at: 2026-12-14T11:51:18.690625+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/oauth-provider-route.test.ts

## Purpose
Integration test for the `/account/oauth/:provider/callback` route. It runs the real Google and GitHub providers and mocks only `fetch` at the providers' servers. It checks what unit tests can't see. The redirect URI sent to the provider is built from `NODE_URL` and not from the request's `Host`. Foreign, missing, or repeated query parameters fail the login. Failed callbacks spend the address rate-limit budget, and successful ones don't.

## Key elements
- **Setup**: `setupTestDb()` is called at module level. `beforeAll` generates an RS256 key pair with `jose`. `beforeEach` sets the environment: `NODE_URL` (`https://api.example/`), the frontend URL, the outbox mail transport, and Google/GitHub client ids and secrets. `afterEach` calls `jest.restoreAllMocks()`.
- **`googleIdToken()`**: signs a Google ID token whose `aud` is the test client id.
- **`mockProviders(idToken)`**: spies on `globalThis.fetch` and answers by URL: Google's token endpoint, GitHub's access-token, `/user` and `/user/emails` endpoints. Any other URL rejects with "unexpected fetch". It returns the spy so tests can inspect calls.
- **`extraQuery(provider)`**: adds Google's RFC 9207 `iss` parameter to the redirect query. GitHub gets nothing extra.
- **`start(provider)`**: calls `GET /account/oauth/:provider` and expects a 302. It returns the `state` from the `location` header and the `__Host-oauth_state` and `__Host-oauth_verifier` cookies.
- **`addressRemaining(response)`**: parses `r=` for `"credentials-address"` from the `RateLimit` header. It throws if the header has no address budget.
- **`addressCost(callback, cookies)`**: fires the callback twice and returns the difference in remaining budget. The second request shows the outcome of the first, because the refund lands after the response.
- **`githubCallback(login)`**: fires the GitHub callback for a login that `start` began.
- **`FORGED_COOKIES`**: a fake state/verifier cookie pair.

Test groups:
- **`describe.each(['google','github'])` callback**:
  - A successful sign-in sends `redirect_uri` equal to `${API_BASE}account/oauth/<provider>/callback`. This holds even with a forged `Host: evil.example` and `X-Forwarded-Proto: http`.
  - A repeated `code` redirects with `error=provider_error`, and no provider request is made.
- **Google issuer check (RFC 9207)**: a redirect that names another issuer, or none, fails with `provider_error` and no fetch.
- **Credential budgets**:
  - A forged pair with `?error=access_denied` costs 1 address-budget unit.
  - A garbage code that reaches either provider's exchange (mocked 400 `invalid_grant`) costs 1 unit.
  - A successful callback costs 0 units.

## Relationships
- `@tests/http` provides `api()`, the HTTP client used for all requests.
- `@tests/setup-test-db` provides `setupTestDb()`, which prepares the database.
- `@tests/environment` provides `setEnvironment()`, which sets the `NODE_*` configuration per test.
- `@tests/cookies` provides `cookieHeader()`, which extracts the OAuth cookies from the start response.
- The neighbor `tests/support/api.ts` is not imported directly. Only `@tests/http` is imported here.

## Notes
- Every success-path test calls `mockProviders(await googleIdToken())`, even for GitHub. The token is only used by Google's endpoint.
- The mocked `fetch` is used on the success path as well as the failure paths. Tests that expect no provider contact assert `expect(spy).not.toHaveBeenCalled()`.
- The limiter writes `r=` before the handler runs and refunds after the response. `addressCost` therefore needs two probe requests.
