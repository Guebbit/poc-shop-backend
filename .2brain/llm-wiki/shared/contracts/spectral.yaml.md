---
source: shared/contracts/spectral.yaml
source_sha256: 63083415b151b871cb57df45a6a46fdfc450320649d6189d066ce527ef10c221
context_sha256: 32331396b10461038f76d586aaf4b401f62575bfa70c7cf1e26e4c49ff360df6
generated_at: 2026-12-14T10:38:23.628120+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.yaml

## Purpose
The main Spectral ruleset for the project's OpenAPI contract. It extends `spectral:oas` and adds house rules that enforce operation and schema naming, explicit security declarations, OpenAPI 3.1 correctness, problem-document error bodies, and request-string length limits. Each rule is set to `error` severity.

## Key elements
- **Built-in rules**: `operation-operationId` and `operation-tags` are set to `error`. `oas3-operation-security-defined` is turned `off` because it is 3.0-shaped and warns on role names in bearer requirements (Spectral issue #2643). The scheme-name typo it would catch is covered by `tests/cross-cutting/identity-guards-follow-the-spec.test.ts`.
- **`operation-security-declared`**: every operation must have a `security` field. `[]` marks a deliberately public operation.
- **`no-nullable-keyword`**: rejects the 3.0 `nullable` keyword. Properties literally named `nullable` under `properties` are exempt. The fix is `type: [X, 'null']` or a `oneOf` with `{type: 'null'}`.
- **`no-refs-typo`**: flags `$refs` where `$ref` was meant.
- **`error-responses-are-problem-json`**: a 4xx/5xx response may declare only `application/problem+json` content.
- **`error-responses-have-a-body`**: a 4xx/5xx response must declare `content`. It is a separate rule so hits are not reported twice. `x-not-problem: true` opts a response out of both rules.
- **`success-body-is-not-an-array`**: a 2xx `application/json` schema must not have `type: array`.
- **`date-fields-have-format`**: a string property named `*At` or `*Date` needs `format: date` or `date-time`, or an `allOf`/`oneOf` that carries the format.
- **`verb-replace-is-put` / `verb-update-is-patch`**: an operationId starting with `replace` must be on PUT, and one starting with `update` must be on PATCH.
- **`operation-id-no-http-verb-prefix` / `operation-id-camel-case`**: an operationId must not start with `post`, `put` or `patch` (`get` is not in the pattern), and it must be camelCase.
- **Schema naming rules** (`request-schema-*`, `response-schema-*`): names ending in `Request` or `Response` must be PascalCase. The no-verb-prefix rules reject `Post`/`Put`/`Patch`/`Get` prefixes.
- **`parameter-name-camel-case`**: component parameter names must be camelCase. `in: header` parameters are excluded because headers are hyphenated on the wire.
- **`string-declares-max-length`**: a string that a request can carry must declare `maxLength`. Only request bodies and parameters are checked. Exemptions include enums, fixed-length formats (`date`, `date-time`, `uuid`, `time`), `format: binary`, and composed schemas. `pattern`, `email` and `uri` alone are not exemptions. See `docs/reference/field-limits.md` for the values by kind.

## Relationships
- `shared/contracts/openapi.root.yaml` is the OpenAPI contract that these rules lint. The rules' `given` paths (for example `$.paths`) are written against its structure.
- `shared/contracts/spectral.asyncapi.names.yaml` and `shared/contracts/spectral.modules.yaml` are sibling Spectral rulesets. Their contents are not visible here, so no specific interaction is documented.

## Notes
- The comments reference Zalando API guidelines 110 and 176, and RFC 9457. The ruleset calls itself a house rule, not the whole Zalando ruleset.
- `scripts/contracts/permission-security.ts` relies on role names in bearer requirements, which is the reason `oas3-operation-security-defined` is off.
- Several rules use a negative `given` filter, so a match always means a real violation.
