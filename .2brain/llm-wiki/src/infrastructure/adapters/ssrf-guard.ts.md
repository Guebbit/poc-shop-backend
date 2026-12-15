---
source: src/infrastructure/adapters/ssrf-guard.ts
generated_at: 2026-12-14T10:53:11.100477+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/ssrf-guard.ts

## Purpose
SSRF guard for outbound requests the server makes on someone else's behalf (today: user-supplied webhook URLs and avatar re-hosting). It follows a strict order: resolve DNS, validate every address, then pin the connection to the validated address. This closes the DNS-rebinding TOCTOU window, where a second lookup could return a different answer. It lives in infrastructure rather than `domain/` because it does DNS I/O. The reasoning behind the refused ranges, and what is left to callers (redirects, timeouts), is in `docs/understand/defences/ssrf.md`.

## Key elements
- `SsrfRefusalReason`: union of refusal reasons: `invalid-url`, `insecure-scheme`, `credentials-in-url`, `dns-resolution-failed`, `unsafe-address`, `unsafe-port`. Callers and tests can branch on it.
- `SsrfRefusedError`: `Error` subclass carrying a typed `reason`.
- `SafeOutboundTarget`: result shape with `hostname` (brackets stripped, for logging), `resolvedAddress` (the single validated address), and `lookup`. `lookup` is a `LookupFunction` meant to be passed as the `lookup` option of an HTTPS request so the connection uses `resolvedAddress` instead of re-resolving.
- `resolveSafeOutboundTarget`: the main entry point. It resolves a URL, validates every address, and returns a pinned target. It is documented as rejecting (not throwing synchronously) for every refusal, and it takes an optional `signal` for the caller's total budget. Its body is past the visible part of the file.
- `parseOutboundUrl` (internal): the no-I/O checks. It refuses unparseable URLs, non-`https:` schemes, and URLs with embedded username/password. None of these has an exemption, not even for the demo host.
- `isPortAllowed` (internal): allows 443 (also the default when no port is given) or ports listed in `outboundConfig().NODE_OUTBOUND_ALLOWED_PORTS`.
- `isAddressUnsafe` (internal): allowlist check. An address passes only if the `range()` classification from the third-party `ipaddr.js` package is `unicast`. It also refuses anything `net.isIP` doesn't recognise and the IPv4-compatible `::/96` block. IPv4-mapped IPv6 is unwrapped via `ipaddr.process`.
- `resolveAllAddresses` (internal): returns a literal IP as-is. For names, it runs `resolve4` and `resolve6` with `Promise.allSettled`, collects all fulfilled addresses, and throws `dns-resolution-failed` if none come back. It races the lookup against the abort signal when one is given.
- `rejectOnAbort` / `abortReason` (internal): make the `resolve4`/`resolve6` calls honour an `AbortSignal`, since `node:dns/promises` resolvers take no signal option. `abortReason` duck-types `name`/`message` rather than using `instanceof Error`.
- `buildPinnedLookup` (internal): a `lookup` that ignores the hostname and always answers with the validated address. It handles both the `{ all: true }` and single-address callback shapes.

## Relationships
- `./config` (`outboundConfig`): supplies `NODE_OUTBOUND_ALLOWED_PORTS` for the port check.
- `./ssrf-exemptions` (`isSsrfExemptOrigin`): imported for the exemption mechanism. Comments say it only ever covers the address check, never scheme or credentials.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/transport/webhook-delivery.ts`: webhook callers that fetch user-supplied URLs.
- `tests/unit/infrastructure/adapters/remote-image.test.ts`: covers the avatar re-host caller.
- Tests: `tests/unit/infrastructure/adapters/ssrf-guard.test.ts`, `tests/cross-cutting/ssrf-conformance.test.ts`, `tests/fuzz/ssrf-guard.fuzz.test.ts`.
- `docs/understand/defences/ssrf.md`: the design doc for the defence.

## Notes
- Validation is an allowlist (`unicast` only), so ranges nobody listed (benchmarking, reserved, NAT64, 6to4, Teredo, site-local) are refused by default.
- Validation fails closed. Every resolved address is checked, so one private address among several refuses the whole hostname.
- `new URL()` normalises decimal, octal and hex IPv4 literals to dotted-decimal before the address check, so those encodings can't bypass it.
- Credentials in a URL are rejected, not stripped, so the request never goes to a URL the owner didn't intend.
- Scheme and port checks run before any DNS query is spent.
- A v4-only or v6-only host is normal: one record type failing doesn't hide the other's answer.
- The `abortReason` duck-typing exists because of a cross-realm `DOMException` mismatch under Jest's VM sandboxing.
