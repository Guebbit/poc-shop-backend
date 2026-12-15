---
source: tests/unit/scenarios/webhook-sink-tls.test.ts
source_sha256: 29fb61b370b66c7452ab91b3e8e3295b2a4a4362456141200018171c4c783c66
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:36:46.397093+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/webhook-sink-tls.test.ts

## Purpose
Unit tests for the committed TLS fixtures used by the demo webhook sink (`scenarios/support/tls/`: a test CA, a leaf certificate and its key). It checks the certificate chain, the names the leaf covers, and its remaining validity. It also runs a real HTTPS handshake to confirm that a client which doesn't trust the CA refuses the connection. The remake recipe lives in `scenarios/tools/generate-webhook-sink-tls.ts`. The frontend's Cypress sink serves the same pair from `scripts/e2e/tls/`, and a separate spec-identity check keeps the two copies identical.

## Key elements
- `TLS_DIRECTORY`, `ca`, `cert`, `key`: the fixture directory and the three PEM files (`webhook-sink-ca.pem`, `webhook-sink-cert.pem`, `webhook-sink-key.pem`), read once at module load.
- `RENEWAL_WINDOW_MS`: 30 days. The expiry test uses it so a remake is due well before the certificates lapse.
- `CLIENT_SCRIPT`: a `fetch(argv[1])` snippet that prints the HTTP status, or `refused:<cause code or message>` on failure.
- `startSink()`: starts an `https` server on the committed leaf. It answers 200 `{}` to every request on a free `127.0.0.1` port and resolves with `{ server, url }`.
- `stopSink(server)`: closes the server.
- `callFromFreshProcess(url)`: runs `CLIENT_SCRIPT` in a new Node process via `execFile`, with `NODE_EXTRA_CA_CERTS` set to an empty string, and returns its stdout.
- Test cases in `describe('the demo webhook sink fixtures')`:
  - **Chain:** the leaf verifies against the CA's public key and `checkIssued` is true. The CA has `ca === true` and the leaf has `ca === false`.
  - **Coverage:** the leaf matches IP `127.0.0.1` and hosts `localhost` and `webhook-tester-tls`, but not `example.com`.
  - **Validity:** both the leaf and the CA have `validTo` more than 30 days from now.
  - **Handshake:** a fresh client calling the sink must resolve to a string starting with `refused:`.

## Relationships
No graph neighbors. The file reads the fixtures under `scenarios/support/tls/` from disk. It references the generator script and the `scripts/e2e/tls/` copy only in comments, and doesn't import them.

## Notes
- The client runs in a separate process so nothing trusted by the test process leaks in. `NODE_EXTRA_CA_CERTS` is blanked for the same reason.
- The validity test depends on the current date. It will start failing once either certificate is within 30 days of expiry, which is the intended prompt to regenerate the fixtures.
- Jest-style globals (`describe`, `it`, `expect`) are used without imports.
- The handshake test only asserts a `refused:` prefix. It doesn't check the specific error code.
