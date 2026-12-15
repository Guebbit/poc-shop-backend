---
source: tests/support/webhook-receiver.ts
source_sha256: c9163fa0dcf7cd78d6469fa25565437e193f35ccdde95b25792735e8e79dafb8
context_sha256: 88afc69727a2278dc1e23f7ad6741722c68ce4cecb152379926ae57efd3b5d0c
generated_at: 2026-12-14T16:08:09.005099+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/webhook-receiver.ts

## Purpose
A test helper that starts a local HTTPS webhook subscriber for integration journeys. It records every delivery it receives and reports whether each was signed with the subscription's secret. It serves the demo sink's certificate and registers the sink's SSRF exemption, so the real SSRF guard and the real TLS client run unchanged.

## Key elements
- `startWebhookReceiver()`: starts the listener and returns a `WebhookReceiver`. It does the following:
  - Snapshots the default TLS roots.
  - Starts an HTTPS test server with the sink credentials.
  - Sets `NODE_WEBHOOK_DEMO_SINK_URL` to the server URL.
  - Calls `registerWebhookSinkExemption()`.
- `WebhookReceiver` (interface):
  - `url`: the `https://127.0.0.1:<port>` origin to subscribe.
  - `answerWith(status)`: sets the status the endpoint returns. The default is 200; use `500` to model a subscriber that is down.
  - `received(secrets)`: returns every delivery so far, oldest first, as `ReceivedWebhook[]`. Each is checked against the given secrets.
  - `stop()`: clears the SSRF exempt origins, restores the original TLS roots, and closes the server.
- `ReceivedWebhook` (interface):
  - `id`: the `webhook-id` header. A redelivery of the same event carries the same id.
  - `type`: the event name, taken from the body's `type` field.
  - `body`: the parsed JSON body.
  - `signed`: whether the signature verifies.
- `SINK_CREDENTIALS`: the key and cert read at module load from `scenarios/support/tls/webhook-sink-{key,cert}.pem`. The leaf certificate's SAN names 127.0.0.1.

## Relationships
- `scenarios/support/doubles/webhook-sink.ts`: supplies `registerWebhookSinkExemption`, the same exemption the development doubles use.
- `src/infrastructure/adapters/ssrf-exemptions.ts`: supplies `clearSsrfExemptOrigins`, called in `stop()`.
- `src/modules/webhooks/tests/verify-signature.fixture.ts`: supplies `verifyWebhookSignatureForTest`. It checks the `webhook-id`, `webhook-timestamp` and `webhook-signature` headers plus the body against the secrets.
- `tests/support/https-test-server.ts`: supplies `startHttpsTestServer`, which provides the listener, `requests()` and `close()`.
- `tests/support/environment.ts`: supplies `setEnvironment`, used to point the sink URL at the listener.
- `tests/support/paths.ts`: supplies `REPO_ROOT`, used to locate the PEM files.
- Used by the journey tests `a-published-note-reaches-its-receiver`, `a-receiver-that-stays-down` and `an-integrator-start-to-finish`.

## Notes
- Call `startWebhookReceiver()` inside the test case, before subscribing. The environment it sets is reset after each case.
- The sink's CA is added to the process-wide TLS roots by the exemption. `stop()` must be called so `tls.setDefaultCACertificates(originalRoots)` restores them. That API needs Node >= 24.5.
- `received()` reads the `webhook-id`, `webhook-timestamp` and `webhook-signature` headers and parses the body as JSON for every recorded request.
