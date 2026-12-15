---
source: shared/cases/security-headers.cases.yaml
source_sha256: c9206689c63f489ec233914e8d3f4443a6387c394c5d47af9a595c0be863b74e
context_sha256: 674f34322e36ce0e6d6f72f4b72367bad2ea8d364f5b4ad9a6345625a9b5850b
generated_at: 2026-12-14T10:36:17.035871+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/security-headers.cases.yaml

## Purpose
A declarative list of test cases describing the security headers every HTTP response must carry, regardless of route. The headers come from `installSecurity` using helmet's defaults. The "twin" implementation is expected to set the same headers with the same values, so this one file serves as a shared contract for both.

## Key elements
- `cases:` is the top-level list. Each entry has a `name` (a human-readable description), a `header` (case-insensitive header name), and either:
  - `value`: the exact expected value, or
  - `absent: true`: the header must not be present.
- Headers expected with a value:
  - `Content-Security-Policy`: `default-src 'self'`, `object-src 'none'`, `script-src 'self'`, `frame-ancestors 'self'`, `upgrade-insecure-requests`, and others.
  - `Cross-Origin-Opener-Policy`: `same-origin`.
  - `Cross-Origin-Resource-Policy`: `same-origin`.
  - `Origin-Agent-Cluster`: `?1`.
  - `Referrer-Policy`: `no-referrer`.
  - `Strict-Transport-Security`: `max-age=31536000; includeSubDomains`.
  - `X-Content-Type-Options`: `nosniff`.
  - `X-DNS-Prefetch-Control`: `off`.
  - `X-Download-Options`: `noopen`.
  - `X-Frame-Options`: `SAMEORIGIN`.
  - `X-Permitted-Cross-Domain-Policies`: `none`.
  - `X-XSS-Protection`: `0`.
  - `Vary`: `Origin`, so shared caches cannot mix CORS variants.
- `X-Powered-By` is the only header marked `absent: true`, so the framework is not announced.

## Relationships
- `shared/cases/ssrf.cases.yaml` is a sibling case file in the same `shared/cases/` directory. Nothing in this file references it directly, so the link is only that both are shared case definitions.

## Notes
- The CSP value is compared as helmet 8 writes it: directives joined with `;` and no space. A helmet upgrade that changes a default will fail this case, and the twin then follows the new value.
- Values such as `'?1'`, `'off'` and `'0'` are quoted in the YAML so they stay strings.
- The header name is case-insensitive, but values are compared exactly.
