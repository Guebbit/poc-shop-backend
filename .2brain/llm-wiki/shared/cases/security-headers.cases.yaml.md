---
source: shared/cases/security-headers.cases.yaml
source_sha256: c9206689c63f489ec233914e8d3f4443a6387c394c5d47af9a595c0be863b74e
context_sha256: 7e54c045121009c67b318245c450cc9d66a51ddc3caee83d106f14d05e964ac9
generated_at: 2026-12-19T10:48:19.555112+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/security-headers.cases.yaml

## Purpose
A shared, data-driven test-case list of the security headers every HTTP response must carry regardless of route. The headers come from `installSecurity` using helmet's defaults. The twin implementation is expected to set the same headers with the same values. The file exists so both implementations can be checked against one source of truth.

## Key elements
- `cases` — the top-level list. Each entry has:
  - `name` — human-readable description of the case.
  - `header` — header name, matched case-insensitively.
  - `value` — the exact value expected, or
  - `absent: true` — the header must not be on the response.
- Headers that must have a value:
  - `Content-Security-Policy` — the full helmet 8 default string: `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `upgrade-insecure-requests`, and others.
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Resource-Policy: same-origin`
  - `Origin-Agent-Cluster: ?1`
  - `Referrer-Policy: no-referrer`
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `X-Content-Type-Options: nosniff`
  - `X-DNS-Prefetch-Control: off`
  - `X-Download-Options: noopen`
  - `X-Frame-Options: SAMEORIGIN`
  - `X-Permitted-Cross-Domain-Policies: none`
  - `X-XSS-Protection: 0`
  - `Vary: Origin` — so a shared cache cannot mix CORS variants.
- `X-Powered-By` — the only `absent: true` case. The framework must not be announced.

## Relationships
- `shared/cases/ssrf.cases.yaml` is a sibling case file in the same `shared/cases/` directory. Nothing in this file references it.
- `shared/contracts/openapi.root.yaml` is a neighbor in the graph. This file does not reference it, and its content gives no sign of any direct interaction.

## Notes
- The CSP is compared as written by helmet 8, with directives joined by `;` and no space. A helmet upgrade that changes a default makes this case fail. The twin then follows the new value.
- YAML quoting matters for some values. `'?1'`, `'off'` and `'0'` are quoted so they stay strings rather than being parsed as other types.
- The Strict-Transport-Security value contains a space (`max-age=31536000; includeSubDomains`) and is compared exactly.
