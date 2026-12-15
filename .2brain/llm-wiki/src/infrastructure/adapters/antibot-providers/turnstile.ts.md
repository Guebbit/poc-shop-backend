---
source: src/infrastructure/adapters/antibot-providers/turnstile.ts
source_sha256: 800a79a6fdc18e4b8212c3efd7880bc1a6a5994d5a92ade5e69ce3f5b48040a2
context_sha256: 2db89ab85fe15763840a7ff53bd792b2b025296e9fb9149455b05a05fbedf7ab
generated_at: 2026-12-14T10:46:16.084690+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-providers/turnstile.ts

## Purpose
Reference implementation of the `HumanChallengeProvider` port using Cloudflare Turnstile. It exposes the public site key and script URL to the client and verifies the client's token server-side against Cloudflare's `siteverify` endpoint. The module doc notes that selecting it means accepting a third-party script in pages and the data-protection implications.

## Key elements
- `turnstileProvider` (exported): `HumanChallengeProvider` named `'turnstile'`.
  - `publicParameters()` returns `siteKey` (from `NODE_ANTIBOT_TURNSTILE_SITE_KEY`, or `''` if unset) and the Turnstile script URL (`scriptUrl`, hosted on `challenges.cloudflare.com`).
  - `verify(token, remoteAddress)` calls `siteverify` and catches any rejection (timeout, network failure, malformed body), logs a warning, and returns `'refused'`.
- `siteverify` (internal): POSTs a form-encoded body (`secret`, `response`, and optional `remoteip`) to `VERIFY_URL`. It uses a 5000 ms `AbortSignal.timeout` and `redirect: 'error'`. A non-OK status is logged and treated as refused. The body is read with `readCappedJson(response, DEFAULT_BODY_CAP_BYTES)`. Only `success === true` yields `'ok'`; everything else is `'refused'`.
- `secretKey()`: reads `NODE_ANTIBOT_TURNSTILE_SECRET` from `antibotConfig()` on each call, so a rotation needs no restart. It throws if the secret is empty.
- `logRefusal(errorCodes)`: logs at error level for `missing-input-secret` / `invalid-input-secret` (a deployment problem). It logs a warning for an empty code list or any code outside the known token-error set. It logs nothing for the visitor-token codes (`missing-input-response`, `invalid-input-response`, `timeout-or-duplicate`). It never logs the token or secret.
- `SECRET_ERROR_CODES` / `TOKEN_ERROR_CODES`: the code sets that drive the logging above.

## Relationships
- `./index`: supplies the `HumanChallengeProvider` type this file implements. The index presumably registers it, but that wiring is not visible here.
- `../antibot-verdict`: supplies the `RungVerdict` type (`'ok'` / `'refused'` are the values returned here).
- `@infrastructure/adapters/config`: `antibotConfig()` provides the site key and secret.
- `@infrastructure/adapters/logger`: the `logger` used to report failures and refusals.
- `@infrastructure/http/read-capped-body`: `readCappedJson` and `DEFAULT_BODY_CAP_BYTES` bound the size of Cloudflare's response body.
- `tests/unit/infrastructure/adapters/antibot-providers/turnstile.test.ts`: the unit tests for this module.

## Notes
- Fail-closed: every failure path (non-200, timeout, redirect, oversized or malformed body, missing `success`) returns `'refused'`, never a pass.
- `secretKey()` is called inside `siteverify` while the request is built. A missing secret throws synchronously there, before any promise exists. The `.catch` in `verify` only covers rejections from the returned promise, so this synchronous throw seems to escape `verify` instead of being turned into `'refused'`.
- Error codes from the response are filtered to strings before logging, since the body is untrusted.
- `// Stryker disable all` blocks wrap the logging calls to exclude them from mutation testing.
