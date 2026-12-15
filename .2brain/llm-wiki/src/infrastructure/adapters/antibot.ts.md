---
source: src/infrastructure/adapters/antibot.ts
source_sha256: b5b44b42fecad3d1f508d4f7ef75be52f9825a64d0aa88670ff550d0aa891371
context_sha256: ec701f9f308cca52edca18d03dad3fd733070450cbcb26c32c4a5dc36941ecbf
generated_at: 2026-12-14T10:46:40.453603+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot.ts

## Purpose
Implements "rung 2" of the anti-automation ladder: deciding whether an email address's domain should be refused, either because it is a known disposable-inbox domain or (optionally) because it has no mail target at all. It only answers yes/no; each caller decides what a `refused` verdict means for its own endpoint. The check is off by default because blocklists need maintenance and can refuse real users of legitimate forwarding services.

## Key elements
- `EmailPolicy` — type `'off' | 'disposable' | 'mx'`, the three postures selectable via `NODE_ANTIBOT_EMAIL_POLICY`.
- `resolveEmailPolicy()` — reads the active policy fresh on each call from `antibotConfig()`. It throws on an invalid value instead of silently falling back to `off`. It is exported so the human-challenge module's `GET /config` entry can publish it.
- `checkEmailPolicy(email)` — the main export. It returns `Promise<RungVerdict>` (`ok` or `refused`). Order of checks:
  1. Policy `off` returns `ok`.
  2. A domain in `NODE_ANTIBOT_EMAIL_ALLOWLIST` returns `ok`.
  3. A domain in `NODE_ANTIBOT_EMAIL_DENYLIST_EXTRA`, or one flagged by `isDisposableEmailDomain` (from `disposable-email-domains-js`), returns `refused`.
  4. Policy `disposable` returns `ok`.
  5. Policy `mx` returns the result of the MX lookup.
- `mxResolver` (internal) — a `node:dns/promises` `Resolver` with a 2000 ms timeout and 1 try, so a slow nameserver cannot stall a signup request.
- `hasMxRecord` (internal) — resolves `false` only on evidence of no mail: NXDOMAIN, a null MX (RFC 7505), or no MX plus no A/AAAA. Timeouts, SERVFAIL and other failures log a warning and resolve `true`.
- `hasAddressRecord`, `addressesOf`, `isNoDataError` (internal) — implement the RFC 5321 §5.1 fallback to A/AAAA when there is no MX. `ENOTFOUND` and `ENODATA` count as "no data"; other errors count as unknown and allow.

## Relationships
- `src/infrastructure/adapters/antibot-verdict.ts` — supplies the `RungVerdict` type returned by `checkEmailPolicy`.
- `src/infrastructure/adapters/config.ts` — `antibotConfig()` provides `NODE_ANTIBOT_EMAIL_POLICY`, `NODE_ANTIBOT_EMAIL_ALLOWLIST` and `NODE_ANTIBOT_EMAIL_DENYLIST_EXTRA`.
- `src/infrastructure/adapters/logger.ts` — used to log warnings when DNS lookups fail and the check fails open.
- `src/modules/account/services/signup.ts` and `src/modules/tasks/services/contact.ts` — neighbors in the dependency graph. The comments name `signup` as a `.then`-chained caller of `checkEmailPolicy`.
- `src/modules/antibot/service.ts` — neighbor in the dependency graph. The file's comments say the human-challenge module's `GET /config` entry publishes the policy via `resolveEmailPolicy`.
- `tests/unit/infrastructure/adapters/antibot.test.ts` — unit tests for this module.

## Notes
- DNS failures fail open: only positive evidence of "no mail" refuses an address.
- `resolveEmailPolicy` is called inside a `.then`, so an invalid env value becomes a rejected promise rather than a synchronous throw. This keeps `.then`-chained callers safe.
- The domain is taken after the last `@` and lower-cased. Allowlist and denylist matching are exact membership checks on that string.
- The allowlist is checked before both the denylist and the upstream disposable list, so it overrides both.
- The upstream disposable list is community-maintained, so its freshness is not this deployment's responsibility. No paid verification API is called.
- Email shape validation is expected to have happened upstream.
