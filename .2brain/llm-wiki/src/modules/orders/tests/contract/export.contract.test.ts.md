---
source: src/modules/orders/tests/contract/export.contract.test.ts
source_sha256: c9d63da0d9d056bb0338a8ad60d092cf69c9ea07d164d5e192ce2ce4c9f39527
context_sha256: 4f7f7114bd356f94a09c19b3450927be5889a65c34178450b21f69e52c05a34b
generated_at: 2026-12-14T13:28:15.307113+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/contract/export.contract.test.ts

## Purpose
HTTP-level contract test for `GET /orders/export`. It checks that the route is reached through the router (`/export` is not read as an order id). It also checks the permission and session requirements, the response headers, and that an oversized result is refused before any file bytes are sent. The CSV's content and the row-cap arithmetic are covered by the service test suite, not here.

## Key elements
- `setupTestDb()` and `afterEach(() => jest.useRealTimers())` set up the database and restore real timers after each test.
- `seedOrderFor(user)` is a local helper. It creates one order for the given user from a single product, so the export has a line to carry.
- The `describe('GET /orders/export')` block has these cases:
  - **Admin success:** returns 200, `text/csv`, an `attachment` disposition named `orders-YYYY-MM-DD.csv`, and `Cache-Control: private, no-store`. The body has 2 lines (header plus one order).
  - **BOM:** the body starts with a byte-order mark (the test reads `codePointAt(0)` as `0xfeff`), so Excel reads accents as UTF-8.
  - **Manager:** a manager also gets 200.
  - **Stale session:** an admin whose session is older than `reauthWindowSeconds('sensitive')` gets 401.
  - **Too large:** with `NODE_ORDER_EXPORT_MAX_ROWS=1` and two orders, the response is 422 `application/problem+json`. It has no `content-disposition` header, and `errors[0].code` is `ORDER_EXPORT_TOO_LARGE`.
  - **Bad filter:** `?status=teleported` returns 422, the list endpoint's own validation response.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) provides the database lifecycle.
- `@tests/http` (`tests/support/http.ts`) provides `api`, `authenticateAs`, `authenticateAsRole`, `bearerForCookie` and `loginCompleting`. These drive requests and authentication.
- `@tests/environment` (`tests/support/environment.ts`) provides `setEnvironment`, used to lower the row cap.
- `@tests/clock` (`tests/support/clock.ts`) provides `freezeDate` and `advanceDate`, used to age the session.
- `@tests/cookies` (`tests/support/cookies.ts`) provides `setCookie`, which extracts the `__Host-session` cookie from the login response.
- `@kernel/config` (`src/kernel/config.ts`) provides `reauthWindowSeconds`, which sets how far to advance the clock.
- `src/modules/users/tests/factories.ts` provides `createAdminUser` and `PLAIN_PASSWORD`.
- `src/modules/products/tests/factories.ts` provides `createProduct`.
- `src/modules/orders/tests/factories.ts` provides `createOrder` and `toOrderItem`.
- The `@tests/contract` import (`tests/support/contract.ts`) is imported for its side effects only. Its exact effect is not visible in this file.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly. It is presumably reached through `@tests/http`.

## Notes
- The stale-session test freezes the clock, logs in, advances past the sensitive window by 1 second, then builds a bearer from the old cookie. It expects 401.
- The BOM test calls `.buffer()` on the request so the body is read as text.
