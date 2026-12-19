---
source: shared/contracts/openapi.root.yaml
generated_at: 2026-12-19T10:49:15.761016+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/openapi.root.yaml

## Purpose
The root OpenAPI 3.1.0 document for the "Boilerplate API" (version `0.1.0`, AGPL-3.0-or-later, contact "API Team"). It holds the API-wide contract that applies to every operation, and the per-module `openapi.yaml` fragments supply the paths. It is written for codegen: client and server stubs, DTOs and SDKs across several languages and projects.

## Key elements
- **`info.description`**: the cross-cutting contract, stated once instead of on each operation.
  - **Language negotiation:** every endpoint honours `Accept-Language`, and one language is picked per request from those enabled in `GET /locales`. The language affects user-facing copy only: translated entity fields (`title`, `description`) and `errors[].message`. It never changes the response shape, the status, or `errors[].code`. An unknown or switched-off language falls back instead of erroring. `Content-Language` and `Vary: Accept-Language` report the pick.
  - **Language exceptions:** language-free reads (`GET /config`, the `/locales` reads) set neither header. The two dictionary reads name the path's language in `Content-Language`. Staff holding `display:Locale` whose first `Accept-Language` choice is a switched-off draft language get draft text, with `Cache-Control: private, no-store`.
  - **Successes:** 2xx returns the resource with no wrapper. Lists are objects (`{ items, meta }` with `PaginationMeta`, or a named key such as `{ methods }`), never top-level arrays. Empty answers are `204`. Creates are `201` with a `Location` header.
  - **Errors:** all 4xx and 5xx are RFC 9457 `application/problem+json`. `type` is always `about:blank`, and `instance` is a `urn:uuid:` URN. The `errors` extension carries the machine `code`. This includes unrouted 404s and 405s (with `Allow`). The page also lists the statuses the HTTP server layer may answer with no body (400, 431, 408, 413).
  - **Accept-Language header:** deliberately not declared per operation, so generated functions don't gain a redundant argument. The description is its contract.
- **`x-error-codes`**: a catalogue of codes that belong to no module. Each entry has a `status`, a `description`, and sometimes `scope: app`. Examples:
  - HTTP-status defaults: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PRECONDITION_FAILED`, `VALIDATION_ERROR`, `UNPROCESSABLE_CONTENT`, `CLIENT_ERROR`, `INTERNAL_SERVER_ERROR`, `METHOD_NOT_ALLOWED`, `CONTENT_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `SERVICE_UNAVAILABLE`, `QUERY_TIMEOUT`, `RATE_LIMITED`, `TOO_MANY_REQUESTS`.
  - Multipart limit codes: `LIMIT_PART_COUNT`, `LIMIT_FILE_SIZE`, `LIMIT_FILE_COUNT`, `LIMIT_FIELD_KEY`, `LIMIT_FIELD_VALUE`, `LIMIT_FIELD_COUNT`, `LIMIT_UNEXPECTED_FILE`, `MISSING_FIELD_NAME`.
  - Cross-cutting checks: `ROLE_MANAGEMENT_REQUIRED`, `SESSION_IDLE`, `ANTIBOT_VERIFICATION_FAILED`.
  - Idempotency: `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_IN_FLIGHT`, `IDEMPOTENCY_OUTCOME_UNKNOWN`, `IDEMPOTENCY_KEY_MISMATCH`.
- The rest of the file (paths, components and other sections) is not shown here.

## Relationships
- **`src/modules/*/openapi.yaml`** (returns, shop-tasks, site, sitemap, stats, stock-alerts, tasks, tax-rules, users, webhooks, wishlist): module fragments. The root's comments say each module declares its own error codes under `x-error-codes` the same way. The bundler merges every fragment's `x-error-codes` into one catalogue, published as the bundled document's top-level `x-error-codes`. Routes that can answer root-owned codes (`SESSION_IDLE`, `ANTIBOT_VERIFICATION_FAILED`) still list them under their own `x-error-codes`.
- **`shared/contracts/spectral.modules.yaml`**, **`shared/cases/request-headers.cases.yaml`** and **`shared/cases/security-headers.cases.yaml`**: listed as graph neighbors. The visible content does not show how they interact with this file.

## Notes
- Error codes are published as a vendor extension, not as an `enum` on `errors[].code`. A new code is then additive rather than a breaking response change (Zalando guideline #112).
- `info.version` is `0.1.0` on purpose. Under SemVer §4, `0.y.z` is initial development, and the first real version is `1.0.0`.
- The description points to `docs/reference/responses.md` for the response conventions.
