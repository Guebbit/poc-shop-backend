---
source: tests/support/https-test-server.ts
source_sha256: 45c08cf98ddc2556c16277e93bf1a90eb23ba5549299e4dc93c84904427c989a
context_sha256: 44f695ba2b0b99fe9bd06f07ee4451796122281f606e3c490434ab0216069c17
generated_at: 2026-12-14T16:01:32.245199+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/https-test-server.ts

## Purpose
Starts a real local HTTPS listener that a test can start and stop itself. It lets the webhooks module's integration suite prove a delivery arrived signed, without pointing at the compose `webhook-tester` service. It serves a committed, throwaway self-signed certificate for `CN=localhost` / `127.0.0.1`, so no suite depends on `openssl`.

## Key elements
- `startHttpsTestServer(respond, credentials?)`: creates an `node:https` server on `127.0.0.1` at an OS-assigned port (port 0). It reads the full request body, records it, then calls `respond(response)`. It resolves to an `HttpsTestServer`. `credentials` defaults to the bundled localhost pair.
- `HttpsTestServer`: `{ url, requests(), close() }`.
  - `url` is `https://127.0.0.1:<port>`.
  - `requests()` returns a copy of the captured requests, oldest first.
  - `close()` stops listening and frees the port.
- `CapturedRequest`: `{ headers, body }`. Headers are as Node parsed them (lower-cased names). The body is the raw, unparsed string, so a test can check a signature over it.
- `TEST_CA_CERT`: a `Buffer` holding `fixtures/localhost-test-cert.pem`. A caller's `node:https` mock injects it as a `ca` entry.
- `LOCALHOST_CREDENTIALS` (private): the key and cert read from `fixtures/localhost-test-{key,cert}.pem`.

## Relationships
- `src/modules/webhooks/tests/integration/delivery.test.ts` is the reference usage named in the file's docblock. It pairs this server with a `node:https` mock and an ssrf-guard mock.
- `tests/support/webhook-receiver.ts` is a graph neighbor, but this file does not import it or reference it in its content.

## Notes
- `NODE_TLS_REJECT_UNAUTHORIZED=0` does not work here. Node reads it at bootstrap, before a test file's top-level code runs. Instead, mock `node:https` so each request gets `{ ca: [TEST_CA_CERT] }`, as in the docblock example.
- The real ssrf guard always refuses loopback addresses, so tests using this server must mock it. That mock is unrelated to TLS and stays separate.
- `respond` is called once per request, so a closure can answer differently attempt to attempt (for example, in a retry test).
- If the request stream errors mid-body, the response socket is destroyed and the request is not captured.
- Binding fails with an error if `address()` is not a TCP address object.
- See `docs/modules/webhooks.md#the-delivery-path`.
