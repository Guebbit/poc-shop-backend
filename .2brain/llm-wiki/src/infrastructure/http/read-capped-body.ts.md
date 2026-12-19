---
source: src/infrastructure/http/read-capped-body.ts
source_sha256: 3b1f7fc6c70267b6037b96dfdacdcd0ef766e1141d69ce223d4e802e92eca976
context_sha256: a11dfc3782e050cf579c9389f8c9c7c66c8e08788d281831731a81504bfb3b8f
generated_at: 2026-12-19T11:02:09.591770+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/read-capped-body.ts

## Purpose
Reads responses from third-party services without trusting their size. Buffering a whole body with the built-in `Response` text and JSON readers means a compromised, misconfigured or redirected provider could make the process hold gigabytes before parsing. These helpers stop at a byte cap instead. They are meant to be used wherever the app calls out and reads the answer, always alongside `redirect: 'error'`.

## Key elements
- `DEFAULT_BODY_CAP_BYTES`: the cap callers share, 1 MiB (1,048,576 bytes).
- `readCappedBytes(stream, maxBytes)`: iterates any `AsyncIterable<unknown>` (a fetch body or an `IncomingMessage`) and returns a `Buffer`.
  - It throws an `Error` as soon as the running total exceeds `maxBytes`.
  - It throws a `TypeError` if a chunk is not a `Uint8Array`.
  - Leaving the loop early cancels or destroys the stream.
- `readCappedText(response, maxBytes)`: reads `response.body` through `readCappedBytes` and decodes it as UTF-8. A null body (204, HEAD) returns `''`.
- `readCappedJson(response, maxBytes)`: runs `readCappedText`, then `JSON.parse`. It returns `unknown`, so the caller must narrow the result. It throws if the body is too long or is not valid JSON.

## Relationships
- Callers in the neighbor list: the antibot provider `src/infrastructure/adapters/antibot-providers/turnstile.ts`, `src/infrastructure/adapters/remote-image.ts`, OAuth `src/modules/account/oauth/providers/client.ts` and `src/modules/account/oauth/providers/github.ts`, `src/modules/account/services/breached-passwords/index.ts`, and the Zammad `src/modules/zammad/client.ts`. These read outbound responses through these helpers.
- `src/infrastructure/config/fields.ts` is also a neighbor, but the file itself doesn't show how the two interact.
- `tests/unit/infrastructure/http/read-capped-body.test.ts` is the unit test for this module.

## Notes
- The cap is checked on cumulative bytes, per chunk. An oversized body is rejected mid-stream, not after it has been fully read.
- The byte stream is concatenated before UTF-8 decoding, so multibyte characters split across chunks are not corrupted.
- `maxBytes` is a required argument on each function. `DEFAULT_BODY_CAP_BYTES` is a constant callers pass in, not an implicit default.
