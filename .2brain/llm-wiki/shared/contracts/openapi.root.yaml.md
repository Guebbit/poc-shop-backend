---
source: shared/contracts/openapi.root.yaml
source_sha256: 73345b0bbb563d5229f4023df86aa1ce111b69c91b4b14eac1d1609aae8983b1
context_sha256: 0932f36aafad741e4dcc0c673360d1a3863e48133d9bcb250ed911c0468c0cc2
generated_at: 2026-12-14T10:37:45.457183+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/openapi.root.yaml

## Purpose
The root OpenAPI 3.1.0 document ("Boilerplate API", version `0.1.0`, AGPL-3.0-or-later) for a codegen-oriented contract meant for multi-project, multi-language use (client/server stubs, DTOs, SDKs). It holds the API-wide conventions (language negotiation, success shapes, error format) and the error codes that belong to no single module. Each module contributes its own `openapi.yaml` fragment, and a bundler merges those with this root.

## Key elements
- **`info.description`**: the API-wide contract, written as prose instead of per-operation declarations:
  - **`Accept-Language` negotiation**: one language is picked per request from the languages switched on in `GET /locales`. It affects user-facing copy, translated entity fields and `errors[].message`, never the response shape, status code or `errors[].code`. Responses carry `Content-Language` and `Vary: Accept-Language`. Language-neutral reads (`GET /config`, the `/locales` reads) set neither header. The dictionary reads name the path's language in `Content-Language`. Staff with `display:Locale` whose first choice is a switched-off draft language get that draft, with `Cache-Control: private, no-store`.
  - **Success conventions**: no wrapper on 2xx. Lists are objects, `{ items, meta }` (`PaginationMeta`) or a named key. An empty answer is `204`. A create is `201` with a `Location` header. The page points to `docs/reference/responses.md`.
  - **Error conventions**: every 4xx/5xx the application answers is RFC 9457 `application/problem+json` (`type` always `about:blank`, `title`, `status`, `detail`, `instance` as `urn:uuid:…`, and an `errors` extension whose `code` is the machine key). This includes undeclared 404 and 405 (with `Allow`). A few statuses (400, 431, 408, 413) can come from the HTTP server layer with no body.
  - **`Accept-Language` is deliberately not declared per operation**; the description is its contract.
- **`x-error-codes`**: the catalogue of cross-cutting error codes. Each entry has `status` and `description`, and most have `scope: app`. It includes:
  - HTTP-status defaults: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PRECONDITION_FAILED`, `VALIDATION_ERROR`, `UNPROCESSABLE_CONTENT`, `CLIENT_ERROR`, `INTERNAL_SERVER_ERROR`, `METHOD_NOT_ALLOWED`, `CONTENT_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE`, `SERVICE_UNAVAILABLE`, `TOO_MANY_REQUESTS`.
  - Multipart limits (multer): `LIMIT_PART_COUNT`, `LIMIT_FILE_SIZE`, `LIMIT_FILE_COUNT`, `LIMIT_FIELD_KEY`, `LIMIT_FIELD_VALUE`, `LIMIT_FIELD_COUNT`, `LIMIT_UNEXPECTED_FILE`, `MISSING_FIELD_NAME`.
  - Gate and guard codes: `ROLE_MANAGEMENT_REQUIRED`, `SESSION_IDLE`, `ANTIBOT_VERIFICATION_FAILED`.
  - Load and rate codes: `QUERY_TIMEOUT`, `RATE_LIMITED` (with `Retry-After` and `details.retryAfter`).
  - Idempotency codes: `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_IN_FLIGHT`, `IDEMPOTENCY_OUTCOME_UNKNOWN`, `IDEMPOTENCY_KEY_MISMATCH` (and possibly more, since the visible content is truncated).

## Relationships
- **Module fragments** (`src/modules/addresses/openapi.yaml`, `src/modules/antibot/openapi.yaml`, `src/modules/api-keys/openapi.yaml`, `src/modules/audit-logs/openapi.yaml`, `src/modules/cart/openapi.yaml`): per-module fragments. Each declares its own `x-error-codes` in the same format. The bundler collects every fragment's codes and the root's into one top-level `x-error-codes` in the bundled document.
- **`src/modules/antibot/openapi.yaml`**: the root owns the `ANTIBOT_VERIFICATION_FAILED` entry. Routes that can return it still list it under their own `x-error-codes`.
- **`shared/contracts/spectral.yaml`** and **`shared/contracts/spectral.modules.yaml`**: Spectral lint rulesets in the same contracts directory. They presumably lint this root and the module fragments, but their contents aren't visible here.
- **`scripts/audit/spec-gaps/SKILL.md`**: an audit skill that sits in the graph next to this spec. Its exact use of the file isn't visible here.

## Notes
- Codes are published as a top-level `x-error-codes` vendor extension, never as an `enum` on `errors[].code`. A new code is therefore additive and not a breaking response change (Zalando guideline #112).
- The version is `0.1.0` (alpha). The first real version will be `1.0.0`, per SemVer §4.
- Entries without `scope: app` (e.g. the idempotency codes, `SESSION_IDLE`, `ROLE_MANAGEMENT_REQUIRED`) appear to be raised by specific guards or routes rather than by the generic status-to-code derivation. This is an inference from the visible entries.
- `UNPROCESSABLE_CONTENT`, `TOO_MANY_REQUESTS` and `CLIENT_ERROR` are derived-code fallbacks. The file says `TOO_MANY_REQUESTS` is sent by nothing today.
