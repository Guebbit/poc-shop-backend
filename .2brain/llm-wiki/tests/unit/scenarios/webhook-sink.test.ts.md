---
source: tests/unit/scenarios/webhook-sink.test.ts
source_sha256: c162c8399bf9d21b7a1e76764d5af5bb94405c82fc8427cd520ffd188d9708e5
context_sha256: 1d2afe949ecc759255fa034ab5489e397bfe389410b859b0b813b82658b11c00
generated_at: 2026-12-14T16:36:53.606189+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/webhook-sink.test.ts

## Purpose
Unit tests for `registerWebhookSinkExemption` from `scenarios/support/doubles/webhook-sink.ts`. They check that the demo webhook sink, configured through `NODE_WEBHOOK_DEMO_SINK_URL`, gets an SSRF exemption for its exact origin and its test CA is trusted. With no sink configured, there is no exemption and no extra trust.

## Key elements
- **`TLS_DIRECTORY`**: path to the committed test CA, leaf cert and key (`scenarios/support/tls`) that the sink serves.
- **`ORIGINAL_ROOTS`**: snapshot of `tls.getCACertificates('default')` taken before any test runs.
- **`afterEach`**: calls `clearSsrfExemptOrigins()` and `tls.setDefaultCACertificates(ORIGINAL_ROOTS)`, so exemptions and trust don't leak between tests.
- **`handshakeWithSink(configure)`**: starts an HTTPS server on a free loopback port (`127.0.0.1`) using `webhook-sink-cert.pem` and `webhook-sink-key.pem`. It passes the origin to `configure`, makes one request with default trust, then closes the server. It resolves `true` if the request completes and `false` if it errors.
- **`describe('registerWebhookSinkExemption')`** cases:
  - The sink's origin, port included, is exempt.
  - The same host on another port, or with no port, is not exempt.
  - An unset URL exempts nothing.
  - A non-URL value (`'not a url'`) does not throw and exempts nothing.
  - With a sink configured, a TLS handshake against the sink succeeds.
  - Registration keeps the public roots and adds exactly one CA (`ORIGINAL_ROOTS.length + 1`).
  - Registering twice still adds the CA only once.
  - With no sink configured, the handshake fails (nothing extra is trusted).

## Relationships
- **`scenarios/support/doubles/webhook-sink.ts`**: the module under test, which provides `registerWebhookSinkExemption`.
- **`src/infrastructure/adapters/ssrf-exemptions.ts`**: supplies `isSsrfExemptOrigin` for assertions and `clearSsrfExemptOrigins` for cleanup.
- **`tests/support/environment.ts`**: supplies `setEnvironment`, used to set or unset `NODE_WEBHOOK_DEMO_SINK_URL` per test.
- **`src/modules/delivery/tests/unit/lost.test.ts`**: a graph neighbor. This file doesn't reference it directly.

## Notes
- `tls.setDefaultCACertificates` needs Node >= 24.5, as the in-file comment says. The restore in `afterEach` relies on it.
- The handshake tests use real TLS against the committed test certificate, not a mock.
