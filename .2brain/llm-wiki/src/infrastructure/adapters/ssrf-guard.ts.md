---
source: src/infrastructure/adapters/ssrf-guard.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:03:42.913673+00:00
=======
generated_at: 2026-12-19T06:12:56.781897+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/ssrf-guard.ts

## Purpose
<<<<<<< HEAD
SSRF guard for outbound requests the server makes on someone else's behalf (today: user-supplied webhook URLs and avatar re-hosting). It enforces **resolve, then validate, then pin**, so a second DNS lookup can't return a different answer once a target is chosen (the DNS-rebinding TOCTOU). It lives in infrastructure rather than `domain/` because it does DNS I/O. The ranges refused, the role of the `ipaddr.js` package, and what is left to callers (redirects, timeouts) are documented in `docs/understand/defences/ssrf.md`.

## Key elements
- **`SsrfRefusalReason`**: union of refusal causes: `invalid-url`, `insecure-scheme`, `credentials-in-url`, `dns-resolution-failed`, `unsafe-address`, `unsafe-port`.
- **`SsrfRefusedError`**: error carrying a typed `reason`, so callers and tests can branch on why a URL was refused.
- **`SafeOutboundTarget`**: the result of a passing URL. It has `hostname` (brackets stripped, for logging), `resolvedAddress` (the one validated address), and `lookup`. `lookup` is a `LookupFunction` meant to be passed as the `lookup` option of Node's `https.request`, so the connection is pinned to that address.
- **`parseOutboundUrl`** (internal): runs the I/O-free checks first. It rejects unparseable URLs, non-`https:` schemes, and embedded username/password. Neither the scheme check nor the credentials check is ever exempted. WHATWG URL parsing normalizes decimal, octal and hex IPv4 literals to dotted-decimal before the address check.
- **`isPortAllowed`** (internal): allows 443 (including an omitted port) plus any ports in `outboundConfig().NODE_OUTBOUND_ALLOWED_PORTS`.
- **`isAddressUnsafe`** (internal): an allowlist check. Only the `ipaddr.js` package's `unicast` range passes. IPv4-mapped IPv6 is unwrapped via `ipaddr.process`. Non-IP strings are refused. The deprecated `::/96` block is refused explicitly because the package reports it as unicast.
- **`resolveAllAddresses`** (internal): a literal IP resolves to itself. Otherwise `resolve4` and `resolve6` run via `Promise.allSettled`, so one record type failing doesn't hide the other. If neither resolves, it throws `dns-resolution-failed`. An optional `AbortSignal` is raced against the lookup via `rejectOnAbort` and `abortReason`, because `node:dns/promises` resolvers take no signal.
- **`buildPinnedLookup`** (internal): returns a `lookup` that ignores the hostname and always answers with the validated address. It supports both the `{ all: true }` array form and the single-address form.
- **`resolveSafeOutboundTarget`**: the main entry point, which resolves a URL, validates every address, and returns a pinned `SafeOutboundTarget`. Its signature and the rest of its body are not visible in the provided excerpt.

## Relationships
- **`src/infrastructure/adapters/ssrf-exemptions.ts`**: imported as `isSsrfExemptOrigin`. By the file's own comments, an exemption covers only the address check and never the scheme or credentials checks.
- **`src/infrastructure/adapters/config.ts`**: provides `outboundConfig()`, whose `NODE_OUTBOUND_ALLOWED_PORTS` drives the port allowlist.
- **`src/infrastructure/adapters/pinned-https.ts`**: a sibling adapter whose tests are in `tests/unit/infrastructure/adapters/pinned-https.test.ts`. The `lookup` pin is meant for use with Node's `https.request`, but the excerpt doesn't show the exact interaction.
- **`src/modules/webhooks/services/subscriptions.ts`** and **`src/modules/webhooks/transport/webhook-delivery.ts`**: webhook modules that fetch user-supplied URLs, the stated callers of this guard.
- **`tests/unit/infrastructure/adapters/remote-image.test.ts`**: covers the avatar re-host use case.
- **`docs/understand/defences/ssrf.md`**: the authoritative description of the defence.
- **Tests**: `tests/unit/infrastructure/adapters/ssrf-guard.test.ts` (unit), `tests/cross-cutting/ssrf-conformance.test.ts` (cross-cutting) and `tests/fuzz/ssrf-guard.fuzz.test.ts` (fuzz).

## Notes
- It fails closed. Any unsafe address in a multi-answer DNS response refuses the whole hostname, and a malformed address counts as unsafe.
- Every refusal is meant to be a rejected promise, including URL-parsing failures, so callers can use a single `.catch()`.
- `abortReason` duck-types on `name` and `message` rather than using `instanceof Error`, because under Jest's VM sandbox the `DOMException` from `AbortSignal.timeout` fails `instanceof` across realms.
- Redirects and timeouts are deliberately left to the caller. The guard only accepts an optional abort signal for its DNS phase.
=======
SSRF guard for outbound requests the server makes to a URL a person supplied (e.g. an outbound webhook, an avatar re-host). It follows the order resolve, then validate, then pin. Once a target is decided, a second DNS lookup can't give a different answer, which closes the DNS-rebinding TOCTOU window. It lives in infrastructure rather than `domain/` because it does DNS I/O. Redirects and timeouts are left to the caller. The rationale is in `docs/understand/defences/ssrf.md`.

## Key elements
- **`SsrfRefusalReason`**: union of refusal causes: `invalid-url`, `insecure-scheme`, `credentials-in-url`, `dns-resolution-failed`, `unsafe-address`, `unsafe-port`.
- **`SsrfRefusedError`**: `Error` subclass with a typed `reason` field, so callers and tests can branch on why a URL was refused.
- **`SafeOutboundTarget`**: the result of a successful check. It has `hostname` (brackets stripped, for logging), `resolvedAddress` (the single validated address), and `lookup`, a `LookupFunction` to pass as the `lookup` option of Node's `https.request` so the connection uses the validated address.
- **`resolveSafeOutboundTarget`**: the main entry point. It resolves a URL, validates every resolved address, and returns a pinned `SafeOutboundTarget`. It takes an optional `signal` for the caller's total time budget. Its full body is not shown here.
- **`parseOutboundUrl`** (internal): `new URL()` parse. It requires `https:` and rejects embedded username/password. It does no I/O, so it runs before any DNS query.
- **`isPortAllowed`** (internal): allows 443 (or an omitted port), plus any port in `outboundConfig().NODE_OUTBOUND_ALLOWED_PORTS`.
- **`isAddressUnsafe`** (internal): allowlist check. It refuses anything that isn't a valid IP, is in the `::/96` block, or whose `ipaddr.js` library `range()` isn't `unicast`. IPv4-mapped IPv6 is unwrapped first via `ipaddr.process`.
- **`resolveAllAddresses`** (internal): a literal IP resolves to itself. A name is looked up with `resolve4` and `resolve6` via `Promise.allSettled`, and the results are merged. It throws `dns-resolution-failed` if neither returns anything. It is raced against the abort signal when one is given.
- **`rejectOnAbort` / `abortReason`** (internal): make the DNS lookups honour the caller's abort signal, since `resolve4`/`resolve6` take none. `abortReason` duck-types `name`/`message` to normalise the abort reason into an `Error`.
- **`buildPinnedLookup`** (internal): returns a `lookup` that ignores the hostname and always answers with the validated address. It supports both the `{ all: true }` and single-address callback shapes.

## Relationships
- **`src/infrastructure/adapters/config.ts`**: supplies `outboundConfig()`, whose `NODE_OUTBOUND_ALLOWED_PORTS` extends the allowed port list.
- **`src/infrastructure/adapters/ssrf-exemptions.ts`**: `isSsrfExemptOrigin` is imported here. The comments say an exemption covers only the address check, never the scheme or credentials checks.
- **`src/infrastructure/adapters/pinned-https.ts`**: a neighbor in the graph. The pinned `lookup` is designed to be passed to `https.request`, and this adapter has a unit test.
- **`src/modules/webhooks/services/subscriptions.ts`** and **`src/modules/webhooks/transport/webhook-delivery.ts`**: webhook modules that are graph neighbors and consumers of the guard.
- **Tests**: `tests/unit/infrastructure/adapters/ssrf-guard.test.ts` (unit), `tests/fuzz/ssrf-guard.fuzz.test.ts` (fuzz), `tests/cross-cutting/ssrf-conformance.test.ts` (cross-cutting), plus `tests/unit/infrastructure/adapters/pinned-https.test.ts` and `tests/unit/infrastructure/adapters/remote-image.test.ts`, which exercise it through their callers.

## Notes
- **Fail closed**: if any resolved address is unsafe, the whole hostname is refused, even when other answers are fine. The guard never checks only the first address.
- **Refusals reject, never throw**: the documentation says every refusal, including URL parsing errors, surfaces as a rejected `Promise`, so callers can use a single `.catch()`.
- **WHATWG URL normalization**: decimal, octal and hex IPv4 literals are canonicalised by `new URL()` before the address check.
- **No development exception on the scheme**: `https:` is required even for exempt hosts.
- **`::/96` (IPv4-compatible IPv6)** is refused by explicit CIDR because the `ipaddr.js` library classifies it as unicast.
- **Jest realm quirk**: `abortReason` avoids `instanceof Error` because of cross-realm `DOMException` mismatches under Jest's VM sandboxing.
>>>>>>> core
