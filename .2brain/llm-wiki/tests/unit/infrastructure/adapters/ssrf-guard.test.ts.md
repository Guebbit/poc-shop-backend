---
source: tests/unit/infrastructure/adapters/ssrf-guard.test.ts
source_sha256: fb30bdec157c784e687e1915346da3093bd2d374fa4131525fe3be581d5ac904
context_sha256: 58385d8ba705b0dab48541359badebe7c2340d86fb57b063afc851074eac1fc9
generated_at: 2026-12-14T16:18:13.439826+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/ssrf-guard.test.ts

## Purpose
Unit test table for `resolveSafeOutboundTarget`, the SSRF guard for outbound requests. It covers address and port rules, scheme and credential checks, the DNS-pinned result, the origin exemption, and abort-signal handling. DNS is mocked so no case depends on a real resolver. The hostile-URL table lives in `tests/fuzz/ssrf-guard.fuzz.test.ts`.

## Key elements
- `dns` / `mockDns(v4, v6?)`: typed handles on the mocked `resolve4`/`resolve6` from `node:dns/promises`. `mockDns` scripts each family's answer. An `Error` becomes a rejection, and the AAAA default is an `ENODATA` rejection.
- `beforeEach`: resets both DNS mocks.
- `::/96` block: IPv4-compatible loopback and metadata literals are refused with `unsafe-address`.
- Port rule: ports such as 22, 6379 and 8443 are refused with `unsafe-port`, while the default port and 443 are allowed. Ports listed in `NODE_OUTBOUND_ALLOWED_PORTS` (set via `setEnvironment`) are allowed, and only those. An exempt origin is allowed on its own port only.
- Scheme and credentials: unparseable input gives `invalid-url`, non-https gives `insecure-scheme` without calling DNS, and userinfo gives `credentials-in-url`. Credentials are refused even on an exempt origin.
- Embedding forms: 6to4, NAT64 and Teredo literals are refused even when the embedded IPv4 is public. A public IPv4-mapped literal is allowed and pinned as `::ffff:5db8:d707`. A public IPv6 literal is pinned with brackets stripped and family 6.
- Name resolution:
  - A private AAAA answer beside a public A answer is refused.
  - A missing family doesn't hide the other family's answer.
  - One address is pinned, and `target.lookup` returns it for single and `{ all: true }` calls.
  - A malformed DNS answer fails closed with `unsafe-address`.
- Origin exemption: an exempt name resolves and is pinned to the private address DNS returned. If the name doesn't resolve, it fails with `dns-resolution-failed`. Subdomains, suffixes, prefixes, trailing-dot FQDNs and neighbouring literals are not exempt. Matching ignores hostname case, and bracketed IPv6 literal origins work.
- Abort signal: an already-aborted signal rejects with its reason, and a non-Error reason is wrapped in an `Error` carrying its text. A signal that fires while DNS is pending also rejects with the abort reason (the last case is cut off in the provided content).

## Relationships
- `src/infrastructure/adapters/ssrf-guard.ts`: provides `resolveSafeOutboundTarget`, the unit under test. Its result exposes `hostname`, `resolvedAddress` and `lookup`.
- `src/infrastructure/adapters/ssrf-exemptions.ts`: provides `registerSsrfExemptOrigin` and `clearSsrfExemptOrigins`. Tests register origins and clear them in `afterEach` or inline.
- `tests/support/environment.ts`: supplies `setEnvironment`, imported as `@tests/environment`. It sets or unsets `NODE_OUTBOUND_ALLOWED_PORTS` in the port-rule tests.

## Notes
- Literal IPs never reach DNS. Only hostnames go through the mocked resolvers.
- Exemption and env state is global, so the suites reset it in `afterEach`. The credentials-on-exempt-origin test calls `clearSsrfExemptOrigins()` at the end of the test body, so a failed assertion would skip it.
- The exemption bypasses only the address check. The port rule, credential rule and DNS-failure rule still apply.
