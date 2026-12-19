---
source: shared/cases/log-redaction.cases.yaml
generated_at: 2026-12-19T10:47:48.226052+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/log-redaction.cases.yaml

## Purpose
A shared, language-neutral table of test cases that pins what a log line or trace span must hide. Both BEnode and its PHP twin run these cases against their own loggers, so the two backends redact identically. The masking code lives in each backend. These rows are the contract. Each `redact` case is paired with a `keep` case that bounds it.

## Key elements
The top-level `cases:` list holds entries with `name`, `kind`, an input (`key` or `input`) and `expect`. There are three kinds:
- **`key`**: checks whether the value under a field or header name is replaced (`expect: redact`) or left alone (`expect: keep`).
  - Redacted: `password`, `newPassword`, `x-api-key`, `Antibot-Challenge-Token`, `__Host-session`, `webhookSecret`, `x-hub-signature`, the bare `key`, and `email`.
  - Kept: `idempotencyKey`, `statusCode`, `code`, `linkCount`, and `to`.
  - Names match across camelCase, snake_case and kebab-case. Compound names can be made sensitive by a fragment.
- **`message`**: checks free-text masking.
  - Email addresses, IPv4 addresses and IPv6 addresses become `{hash:X}`. `X` is the keyed digest input: lowercased, with no port. It is the same digest the `email` field gets.
  - A trailing full stop and a port stay outside the hash.
  - Unicode local parts and domains count as addresses. Plus tags stay in the address.
  - Look-alikes are kept as they are: `@types/node`, an image-name suffix such as `logo@2x.png`, `12:30:45`, ObjectIds, `999.1.1.1`, `1.2.3.4.5`, `Cache::get`, and `hmac:0123456789ab`.
  - Credential shapes are masked to `[REDACTED]`.
- **`traceUrl`**: checks the request target a span may record.
  - Listed secrets and parameters named in `sensitiveFields`, or containing a `sensitiveKeyFragments` entry, get the value `REDACTED`. Examples are `email`, `code`, `state`, `access_token`, `token`, `api_key` and `x-api-key`.
  - An email or IP address in any other parameter's value becomes `{hash:X}`.
  - Credential shapes are masked wherever they appear: in the path, the parameter name or the value.
  - Queries with no secret are left unchanged.

Credential shapes:
- An API key is `sk_` + 8 characters + `_` + 43 or more characters from `[A-Za-z0-9_-]`. A session id is `ses_` + 43 or more of the same characters.
- The prefix stays readable, so `sk_a1b2c3d4_` is kept and only the secret part is masked.
- A secret one character too short, a bare `sk_a1b2c3d4`, `sk_test_abc123`, and `addresses_<uuid>` are left alone.

## Relationships
The graph neighbor is `shared/cases/crypto.cases.yaml`. It is another shared case table, which suggests the same cross-backend pattern. The `{hash:X}` placeholder stands for the keyed digest that the backends compute. This file does not define that digest, so any link to the crypto cases is not visible here.

## Notes
- `{hash:X}` is a placeholder, not literal output. A runner has to substitute the backend's real keyed digest of `X`.
- The marker differs by kind: `[REDACTED]` in messages, bare `REDACTED` in trace URLs. The URL form follows the OTel `url.query` convention.
- Credential shapes have no word-boundary requirement, so a shape glued to other text is still masked.
- The `key` cases check specific names, for example that `idempotencyKey` is not caught by the bare `key` and `linkCount` is not caught by `linkurl`. Changes to the sensitive-name rules need matching `keep` cases.
