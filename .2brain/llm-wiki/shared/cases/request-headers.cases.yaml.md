---
source: shared/cases/request-headers.cases.yaml
source_sha256: ef1c6c0b5444ec5315cb01ff9e81334acc7a29c219d5e908751cd771dde1928c
context_sha256: 2a88736e3f167c159c4f844ecb84b950245555befd2e88bf24e18c9e7663c3bc
generated_at: 2026-12-19T10:48:13.838071+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/request-headers.cases.yaml

## Purpose
A shared, data-only table of test cases for two request-header readers: `If-Match` parsing on writes and `x-request-id` handling. Each case is a named input/expected-output pair, so implementations can be checked against the same expectations.

## Key elements
All entries live under a top-level `cases:` list. Each has a `name` and a `kind`.

- **`kind: if-match`** reads `If-Match` per RFC 9110 §13.1.1. Fields: optional `header`, `expect`, and `tags` (used when `expect` is `tags`).
  - `expect: unconditional`: no header, so the write runs without a check.
  - `expect: any`: the header is `*` (surrounding spaces are tolerated), so any current version matches.
  - `expect: tags`: exactly the listed entity-tags. Quotes and the `W/` weak prefix are kept. Lists are split on commas and trimmed.
  - Headers that don't parse give `tags` with `tags: []`. Cases: unquoted tag, `*` mixed with a tag, trailing comma, empty header. Nothing matches, so the write is refused (412) rather than run unconditionally.
  - An empty quoted tag `""` is valid.
- **`kind: request-id`** covers `x-request-id`. Fields: optional `header`, `trustedIngress` (bool), `clientRequestId`, `requestId`.
  - `clientRequestId: kept` means a canonical UUID (any version, either case) is recorded as the caller's id. `dropped` means anything else, including a missing header.
  - `requestId: generated` means the service answers with a fresh id. `requestId: client` means the client's id is used, and only when `trustedIngress: true` and the id is a valid UUID.
  - Dropped cases: not a UUID, a UUID plus a trailing newline, trailing text, no hyphens, a non-hex digit, or no header.

## Relationships
- `shared/contracts/openapi.root.yaml` is the API contract neighbor in the dependency graph. These cases presumably exercise header behavior described by that contract. This file doesn't reference it directly.

## Notes
- A trailing `\n` after a UUID must be rejected. The header comment says `$` must not match before a trailing newline, a common regex pitfall. The case uses a double-quoted YAML string so the `\n` is a real newline.
- A malformed id is dropped even behind a trusted ingress.
- A weak tag (`W/"a"`) never equals a strong one because the prefix is kept.
- `header` is omitted, not empty, to mean "no header". An explicit `''` for `if-match` is the "empty header does not parse" case.
