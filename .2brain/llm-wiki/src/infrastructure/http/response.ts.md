---
source: src/infrastructure/http/response.ts
source_sha256: cc4af8fb6145fba3e08234f3104b0ee37c0f2d04f03f5b5d2f2469f35cd19ddb
context_sha256: d6e22721a6548933ff442d3d1c3238d907e26826b1820e0b1159db0eb238579f
generated_at: 2026-12-14T11:05:30.323450+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/response.ts

## Purpose
Response serialisers for the HTTP layer. Successes go on the wire as the bare resource (or a list object, or a bodiless 202/204). Failures go out as RFC 9457 problem details (`application/problem+json`) whose `errors` extension carries machine codes. Internally both outcomes share one `ServiceResult` union discriminated on `success`; only the serialisers in this file write to the wire.

## Key elements
- **`ResponseNeutral` / `ResponseSuccess<T>` / `ResponseReject` / `ResponseErrorItem`**: the internal result types.
  - `success` is a literal `true` or `false`, so the union narrows on that field alone.
  - `ResponseSuccess` forbids `errors`.
  - `ResponseReject` carries `message` (the problem title), an explicit `data: undefined`, and a non-empty `errors` array.
  - `ResponseErrorItem` is `{ code: ErrorCode, message, details? }`, with `code` typed against the generated `@api/error-codes` catalogue.
- **`generateSuccess(data, status = 200)`**: builds a success result without needing an Express `Response`, which suits tests and workers.
- **`successResponse(response, data, status = 200)`**: sends the payload itself via `.json()`.
- **`createdResponse(response, data, location)`**: sends a 201 with a `Location` header (RFC 9110 §9.3.3).
- **`createdOrOk(response, data, status, location)`**: sends `createdResponse` when `status === 201`, otherwise `successResponse` with that status.
- **`acceptedResponse(response)`**: sends a bodiless 202 through `.end()`.
- **`noContentResponse(response)`**: sends a bodiless 204 through `.end()`.
- **`resolveErrorTitle(status)`**: returns the English status phrase.
  - It overrides Node's older names for 413 ("Content Too Large") and 422 ("Unprocessable Content").
  - Unknown statuses fall back to `Server Error` or `Client Error`.
- **`generateReject(status = 400, errors = [])`**: builds the reject envelope. `errors` accepts strings and/or structured items.
- **Internal helpers (not exported)**:
  - `resolveErrorCode(status)` derives an UPPER_SNAKE code from the status title. It falls back to `CLIENT_ERROR` for names not in the catalogue, and uses `INTERNAL_SERVER_ERROR` for any 5xx except 503.
  - `resolveErrorText(status)` looks up the translated `generic.error-<code>` text via `t()`.
  - `normalizeErrors(status, errors)` guarantees at least one item. It turns strings into `{ code, message }` and fills in a missing `code` or `message` on structured items. `details` is only included when present.
- The file continues past what is shown here. It documents a 429 builder that guarantees `details.retryAfter` is present, and `rejectResponse` turns that value into the `Retry-After` header.

## Relationships
- **`@api/error-codes`** supplies `ERROR_CODES` and the `ErrorCode` type.
- **`@infrastructure/i18n`** supplies `t` for the translated fallback text.
- **`@infrastructure/http/middlewares/locale`** is imported for `labelNeutralRefusal`. The shown part of the file does not use it.
- **`src/infrastructure/http/middlewares/idempotency.ts`**: the doc comments say the idempotency ledger wraps both `json` and `end`. This is why `acceptedResponse` and `noContentResponse` use `.end()`, so a keyed route that answers with a bodiless response is still recorded and replayed.
- **Other neighbours**: `controller.ts`, `errors.ts`, the app routes and error-handling modules, and the other middlewares are listed as graph neighbours of this file. The shown portion does not show how they use it.

## Notes
- Clients are meant to branch on `errors[].code`, never on `message`.
- `title` stays in English on purpose, because it names the status class (RFC 9457 §3.1.3). The translated text lives in `detail` and in `errors[].message`.
- `generateReject` takes no `message` parameter on purpose, so each status has exactly one title.
- The default reject status is 400, chosen as a safer accidental default than 500.
- Express 5's `.json(undefined)` would send a JSON content type with zero bytes, which is why the bodiless helpers use `.end()`.
- Use `createdResponse` or `createdOrOk` for creates. A 201 without `Location` reads as "the resource is the target URI", which would name the collection.
