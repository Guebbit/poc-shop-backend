---
source: tests/fuzz/ssrf-guard.fuzz.test.ts
source_sha256: 2f4024b4a03a5092f88d8f54c52a18799c5fea6c67dfe9a3c0ea936e15952833
context_sha256: 779e82524f6ca8517d19afd03dcc9f9e00df295d1ef7eb6e4167e2db20045188
generated_at: 2026-12-14T15:33:03.874621+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/fuzz/ssrf-guard.fuzz.test.ts

## Purpose
A deterministic, table-driven Jest suite that runs `resolveSafeOutboundTarget` (the SSRF guard) against known hostile URLs: private, loopback, link-local/metadata, IPv6-mapped/NAT64/6to4/Teredo, obfuscated IPv4 literals, DNS names resolving to private space, plus scheme and credential abuse. It lives under the top-level `tests/fuzz/` rather than a module's, because the guard is infrastructure and deleting a calling module must not delete the guard's only tests. It uses a fixed table instead of `fast-check` because each case has one correct answer and the known bypass techniques are the inputs worth testing.

## Key elements
- **`jest.mock('node:dns/promises')`**: replaces `resolve4`/`resolve6` with `jest.fn()`s so the suite never depends on real DNS.
- **`mockDns(v4, v6?)`**: configures both resolvers to resolve with an address array or reject with an `Error`. `v6` defaults to rejecting with `ENODATA`.
- **`beforeEach`**: resets both DNS mocks.
- **Literal IP hostiles (`it.each`)**: about 30 URLs, each of which must reject with `SsrfRefusedError` and `reason: 'unsafe-address'`.
  - Covers RFC 1918, loopback, link-local (`169.254.169.254`), CGNAT, broadcast, unspecified, multicast, IPv6 loopback, ULA and link-local.
  - Covers IPv4-mapped IPv6 and decimal, octal and hex IPv4.
  - Covers NAT64, 6to4 (including an encoded metadata endpoint) and Teredo.
  - Covers non-routable ranges that a known-bad list would miss: `0.x`, benchmarking, class E, IETF assignments, documentation, local-use NAT64 and site-local.
- **Scheme/credential/invalid-URL cases**: `http://` gives `insecure-scheme`, `user:pass@` gives `credentials-in-url`, and a non-URL string gives `invalid-url`. The first two assert that no DNS query was made.
- **DNS-answer cases**: refused (`unsafe-address`) when the only answer is private, when any one of several answers is private (fail closed), or when the v4 answer is private and the v6 answer is public. A public-only answer is accepted. If neither record type resolves, the reason is `dns-resolution-failed`.
- **Literal-IP case**: a public literal IPv4 is accepted without calling `resolve4` or `resolve6`.
- **Pinned lookup**: `target.lookup` always returns the validated address, in both `{all:false}` and `{all:true}` forms. DNS is consulted exactly once.
- **Exempt-origin suite**: registers `https://127.0.0.1:8443` via `registerSsrfExemptOrigin` and clears it in `afterEach` with `clearSsrfExemptOrigins`.

## Relationships
- **`src/infrastructure/adapters/ssrf-guard.ts`**: the system under test. The suite imports `resolveSafeOutboundTarget` and `SsrfRefusedError`, and asserts on the error `reason` codes and on the returned `resolvedAddress` and `lookup`.
- **`src/infrastructure/adapters/ssrf-exemptions.ts`**: provides `registerSsrfExemptOrigin` and `clearSsrfExemptOrigins`. The exemption suite uses them to test the whole-origin (scheme, host and port) exemption.

## Notes
- Exempt-origin cases use literal IPs because literals bypass DNS, so no `mockDns` is needed.
- Under an exemption, a different port or host on a private address is refused with `unsafe-port`. A different private host with no port is `unsafe-address`.
- Exemption does not relax `http:` (`insecure-scheme`) or credential checks (`credentials-in-url`).
- Once the exemption is cleared, the former exempt origin fails with `unsafe-port` rather than `unsafe-address`, as asserted in the last test.
- The 6to4 and Teredo cases exist because `embeddedIPv4()` in `ssrf-guard.ts` never unwraps those forms. Without them, a 6to4 literal for the metadata endpoint would look like an ordinary global address to the other checks.
- Doc reference: `docs/understand/defences/ssrf.md#ranges-refused-and-why`.
