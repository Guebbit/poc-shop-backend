---
source: src/modules/cart/tests/integration/analytics-consent.test.ts
source_sha256: 43cf65bc12664c00de04a8e55dcb8314a004f1afb76f14ac23541c422e70bb88
context_sha256: ff865f51a0950758c58ee9e5a6eeaab65253bc0ddfa8b0a930b1964443ba8ce5
generated_at: 2026-12-14T12:22:48.161809+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/analytics-consent.test.ts

## Purpose
Integration test for which analytics-consent value a `cart_item_added` event carries when a user adds a product via `POST /cart/items`. It goes through the full stack (login, auth middleware, route, service). The rule it checks is that a stored account answer outranks the `Analytics-Consent` banner header, and only an account that was never asked takes the header.

## Key elements
- **`jest.mock('@infrastructure/observability/analytics', ...)`**: replaces the module with the real one, except `emitAnalyticsEvent` is wrapped in `jest.fn(actual.emitAnalyticsEvent)`. The real implementation still runs and calls can be recorded.
- **`setupTestDb()`**: sets up the test database.
- **`addToCart(consent, header?)`**: helper that does the following:
  - Creates a verified user. When `consent` is defined, the user gets `analyticsConsent` and `analyticsConsentAt`. When it is `undefined`, the user was never asked.
  - Creates a product and logs in with `loginBearer`.
  - Observes `emitAnalyticsEvent` with `observePort`.
  - POSTs `{ productId, quantity: 1 }` with the bearer token and, optionally, the `Analytics-Consent` header.
  - Asserts a 200 response.
  - Returns the first emitted event whose `event` is `cartAnalyticsEvents.CART_ITEM_ADDED`.
- **Test cases** (asserting on `event?.analyticsConsent`):

| Stored answer | Header | Expected |
|---|---|---|
| opted in | none | `true` |
| opted in | `'false'` | `true` |
| refused | `'true'` | `false` |
| never asked | `'true'` | `true` |
| never asked | none | `undefined` |
| never asked | `'false'` | `false` |

## Relationships
- `src/infrastructure/observability/analytics/index.ts`: the mocked and observed analytics port. The test inspects its `emitAnalyticsEvent` calls.
- `src/modules/cart/analytics.ts`: provides `cartAnalyticsEvents`, whose `CART_ITEM_ADDED` identifies the event to inspect.
- `src/modules/users/tests/factories.ts`: `createUser` builds users with or without a stored consent answer.
- `src/modules/products/tests/factories.ts`: `createProduct` supplies the product added to the cart.
- `tests/support/http.ts`: `api()` for requests and `loginBearer` for the auth token.
- `tests/support/ports.ts`: `observePort` records calls to the port function.
- `tests/support/setup-test-db.ts`: `setupTestDb` for DB lifecycle.
- `tests/support/api.ts`: listed as a graph neighbor, but this file does not import it directly.

## Notes
- The module is mocked with a wrapper instead of `jest.spyOn`. According to the in-file comment, `jest.spyOn` cannot redefine the non-configurable property that a CommonJS namespace import exposes under swc.
- Imports use the `@tests/...` alias (`@tests/http`, `@tests/ports`, `@tests/setup-test-db`).
- The in-file doc links to `docs/understand/data-protection.md#before-consent-what-the-browser-stores-and-sends`.
