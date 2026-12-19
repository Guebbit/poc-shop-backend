---
source: src/infrastructure/adapters/ssrf-guard.ts
generated_at: 2026-12-19T10:58:03.587907+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/ssrf-guard.ts

## Purpose
SSRF guard for outbound requests this server makes on someone else's behalf, such as a user-supplied webhook URL or an avatar re-host. It resolves DNS, validates every resolved address, then pins the connection to the validated address. A second DNS lookup therefore can't return a different answer (the DNS-rebinding TOCTOU). It lives in infrastructure because it does DNS I/O. Range rationale and what is left to callers (redirects, timeouts) are documented in `docs/understand/defences/ssrf.md`.

## Key elements
- `SsrfRefusalReason`: union of refusal causes: `invalid-url`, `insecure-scheme`, `credentials-in-url`, `dns-resolution-failed`, `unsafe-address`, `unsafe-port`.
- `SsrfRefusedError`: error class carrying a typed `reason`, so callers and tests can branch on why a URL was refused.
- `SafeOutboundTarget`: result shape with `hostname` (brackets stripped, for logging), `resolvedAddress`, and a `lookup` function meant to be passed as the `lookup` option of an HTTPS request, so the connection uses the validated address.
- `parseOutboundUrl` (internal): no-I/O checks. It requires a parseable URL, the `https:` scheme and no embedded credentials. It relies on `new URL()` to normalize decimal, octal and hex IPv4 encodings to dotted-decimal.
- `isPortAllowed` (internal): allows 443 (or an omitted port) plus any port in `outboundConfig().NODE_OUTBOUND_ALLOWED_PORTS`.
- `isAddressUnsafe` (internal): an allowlist check. Only the third-party `ipaddr.js` library's range `unicast` passes. IPv4-mapped IPv6 is unwrapped first, the deprecated `::/96` block is refused by CIDR, and non-IP strings are refused.
- `resolveAllAddresses` (internal): returns a literal IP as-is. Otherwise it runs `resolve4` and `resolve6` via `Promise.allSettled`, so a v4-only or v6-only host still resolves. It throws `dns-resolution-failed` if neither returns anything. It can be raced against an `AbortSignal`.
- `abortReason` and `rejectOnAbort` (internal): make the DNS lookups honour the caller's abort signal, since `node:dns/promises` `resolve4`/`resolve6` accept none. `abortReason` duck-types `name`/`message` instead of using `instanceof Error`.
- `buildPinnedLookup` (internal): a `lookup` function that ignores the hostname and always answers with the pinned address. It handles both the `{all: true}` array form and the single-address form.
- `resolveSafeOutboundTarget`: the main entry point. It resolves a URL, validates every address and returns a pinned `SafeOutboundTarget`. It fails closed: any unsafe address refuses the whole hostname. It is documented to reject, not throw synchronously, for every refusal. The rest of its body is beyond the visible excerpt.

## Relationships
- `src/infrastructure/adapters/config.ts`: supplies `outboundConfig()`, which provides `NODE_OUTBOUND_ALLOWED_PORTS`.
- `src/infrastructure/adapters/ssrf-exemptions.ts`: provides `isSsrfExemptOrigin`, which is imported here. Comments say an exemption covers only the address check. It never covers the scheme or credentials checks.
- `src/infrastructure/adapters/pinned-https.ts`: a neighboring adapter. The `lookup` pin is designed to be passed as the `lookup` option of an HTTPS request, which fits this kind of consumer.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/transport/webhook-delivery.ts`: webhook callers that handle user-supplied URLs.
- Tests: `tests/unit/infrastructure/adapters/ssrf-guard.test.ts` (unit), `tests/fuzz/ssrf-guard.fuzz.test.ts` (fuzz), `tests/cross-cutting/ssrf-conformance.test.ts` (cross-cutting), plus `tests/unit/infrastructure/adapters/pinned-https.test.ts` and `tests/unit/infrastructure/adapters/remote-image.test.ts`.

## Notes
- Resolving, validating and pinning in that order is the core invariant. Never let Node re-resolve the hostname at connect time.
- The scheme and credentials rules have no development or demo exemption.
- Every resolved address is checked, not just the first.
- Redirects and timeouts are deliberately left to the caller.
- The `abortReason` duck-typing exists because Jest's VM sandbox makes `DOMException` fail `instanceof Error`.
