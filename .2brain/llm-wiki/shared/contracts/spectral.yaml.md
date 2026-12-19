---
source: shared/contracts/spectral.yaml
source_sha256: 63083415b151b871cb57df45a6a46fdfc450320649d6189d066ce527ef10c221
context_sha256: 659cc48641da87ab988fd42296ceaaec034a9aa0b1b3fe41af9c03fb203515d9
generated_at: 2026-12-19T10:49:45.827543+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.yaml

## Purpose
A Spectral ruleset that lints the project's OpenAPI 3.1 contracts. It extends the built-in `spectral:oas` ruleset and adds house rules that enforce documentation, security declarations, error-body shape, naming conventions and field-limit discipline.

## Key elements
- **Built-in adjustments**: `operation-operationId` and `operation-tags` are set to `error`. `oas3-operation-security-defined` is turned `off` because Spectral's 3.0-shaped rule warns on role names in bearer requirements (e.g. `bearerAuth: [admin]`).
- **`operation-security-declared`**: every get/put/post/patch/delete operation must have a `security` field. `[]` means public.
- **`no-nullable-keyword`**: rejects the 3.0 `nullable` keyword. It must be written as `type: [X, 'null']` or as `oneOf` with `{ type: 'null' }`. Properties literally named `nullable` are exempt.
- **`no-refs-typo`**: flags `$refs` used in place of `$ref`.
- **`error-responses-are-problem-json`**: 4xx/5xx responses may only declare `application/problem+json` content. `x-not-problem: true` opts a response out.
- **`error-responses-have-a-body`**: 4xx/5xx responses must declare `content`. It is a separate rule so hits aren't reported twice.
- **`success-body-is-not-an-array`**: a 2xx `application/json` schema may not have `type: array`.
- **`date-fields-have-format`**: string properties named `*At` or `*Date` need `format: date` or `date-time`. A schema using `allOf` or `oneOf` is accepted, because the shared schema carries the format.
- **Verb and operationId rules**:
  - `verb-replace-is-put` and `verb-update-is-patch` tie `replace*` and `update*` operationIds to PUT and PATCH.
  - `operation-id-no-http-verb-prefix` rejects `post`, `put` and `patch` prefixes.
  - `operation-id-camel-case` requires camelCase.
- **Schema naming rules**: `request-schema-*` and `response-schema-*` forbid HTTP-verb prefixes (Post, Put, Patch, Get) and require PascalCase names ending in `Request` or `Response`.
- **`parameter-name-camel-case`**: component parameter names must be camelCase. Header parameters are excluded because they are hyphenated on the wire.
- **`string-declares-max-length`**: strings reachable from a request must declare `maxLength`. Exemptions are enums, fixed-length formats (`date`, `date-time`, `uuid`, `time`), `format: binary`, and composed schemas. The rule continues beyond the visible portion of the file.

## Relationships
- `src/modules/account/openapi.yaml` is a contract this ruleset is applied to. Its operations, responses, schemas and parameters must satisfy the rules above.

## Notes
- All custom rules are `error` severity.
- Re-enable `oas3-operation-security-defined` once Spectral ships the 3.1 fix (issue #2643).
- Several rules rely on JSONPath filter expressions in `given`. Each is written to select only offenders, so any match is a real violation.
- The error-body and array rules are described as house rules drawn from Zalando guidelines (176, 110) and RFC 9457. They are not the full Zalando ruleset.
- File comments point to `scripts/contracts/permission-security.ts`, `tests/cross-cutting/identity-guards-follow-the-spec.test.ts` and `docs/reference/field-limits.md` for related context (role names in bearer requirements, scheme-name typo checks, and `maxLength` values by field kind).
