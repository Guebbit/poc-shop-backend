---
source: shared/cases/request-headers.cases.yaml
source_sha256: ef1c6c0b5444ec5315cb01ff9e81334acc7a29c219d5e908751cd771dde1928c
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:36:10.778656+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/request-headers.cases.yaml

## Purpose
A shared, data-driven test-case table for two HTTP request-header readers: `If-Match` (RFC 9110 §13.1.1) and `x-request-id`. Each entry gives an input header and the expected parse result, so implementations can be checked against one definition of the behavior.

## Key elements
- `cases:` — the single top-level list. Every entry has `name`, `kind`, and kind-specific fields.
- `kind: if-match` cases — fields `header` (omitted means no header) and `expect`:
  - `unconditional`: no header, so the write runs without a check.
  - `any`: header is `*` (surrounding spaces are tolerated).
  - `tags`: the exact listed entity-tags, with quotes and `W/` prefix kept, in `tags`. Lists are split on commas and trimmed.
- `kind: request-id` cases — fields `header`, `trustedIngress` (bool), `clientRequestId`, `requestId`:
  - `clientRequestId`: `kept` for a canonical UUID (any version, either case), otherwise `dropped`.
  - `requestId`: `generated` (a fresh id), or `client` when the id is kept and `trustedIngress` is true.

## Relationships
None. The file has no dependency-graph neighbors and is plain data with no imports or references in its content.

## Notes
- An `If-Match` header that does not parse yields `expect: tags` with `tags: []`. Nothing matches, so the write is refused (412) rather than running unconditionally. Unparseable inputs covered: unquoted tag, `*` mixed with a tag, trailing comma, empty header.
- An empty quoted tag `""` is a valid tag. A weak tag `W/"a"` is kept with its prefix, so it never equals the strong `"a"`.
- A malformed id is dropped even behind a trusted ingress. Dropped inputs covered: non-UUID text, trailing text, no hyphens, a non-hex digit, and a UUID followed by `\n`. The newline case enforces that `$` must not match before a trailing newline.
- A missing `request-id` header is treated as no client id (`dropped`).
- The `header` key is omitted, not empty, to mean "no header". An empty-string header is a distinct `if-match` case.
