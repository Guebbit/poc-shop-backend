---
source: src/infrastructure/http/read-capped-body.ts
source_sha256: 3b1f7fc6c70267b6037b96dfdacdcd0ef766e1141d69ce223d4e802e92eca976
context_sha256: 8c8ca369c594a943a2d67e4ac9bf3d60771177c581e726a2941da7ffa8d63388
generated_at: 2026-12-14T11:04:51.373962+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/read-capped-body.ts

## Purpose
Reads responses from third-party services without trusting their size. The built-in `Response` methods for reading JSON or text buffer everything that arrives, so a compromised, misconfigured or redirected provider could make the process hold gigabytes before parsing. These helpers stop reading once a byte cap is exceeded. They are meant to be used wherever the app calls out and reads the answer, always alongside `redirect: 'error'`.

## Key elements
- `DEFAULT_BODY_CAP_BYTES`: the shared cap, 1 MiB (1,048,576 bytes). It is described as ample for OAuth token answers, user records and breached-password ranges, and still stops a flood.
- `readCappedBytes(stream, maxBytes)`: iterates any `AsyncIterable<unknown>` (a fetch body or an `IncomingMessage`) and returns a `Buffer`.
  - It throws a `TypeError` if a chunk is not a `Uint8Array`.
  - It throws an `Error` as soon as the running size exceeds `maxBytes`. Leaving the loop early cancels or destroys the stream.
- `readCappedText(response, maxBytes)`: reads a `Response` body as UTF-8 text through `readCappedBytes`. A null body (204, HEAD) resolves to `''`.
- `readCappedJson(response, maxBytes)`: runs `JSON.parse` on the capped text and returns `unknown`. The caller must narrow the result, since the provider's data is treated as a claim. It throws if the body is too long or is not valid JSON.

## Relationships
- Callers named in the module doc: OAuth providers (`src/modules/account/oauth/providers/client.ts`, `github.ts`), the breached-password lookup (`src/modules/account/services/breached-passwords/index.ts`) and the antibot siteverify (`src/infrastructure/adapters/antibot-providers/turnstile.ts`).
- `src/infrastructure/adapters/remote-image.ts` and `src/modules/zammad/client.ts` are also graph neighbors, which suggests they read outbound responses the same way. The file itself does not say so.
- `src/infrastructure/config/fields.ts` is a graph neighbor. The file shows no direct interaction with it.
- `docs/understand/defences/ssrf.md` documents the related defence.
- `tests/unit/infrastructure/http/read-capped-body.test.ts` covers this module.

## Notes
- The cap is enforced on bytes received, not on a `Content-Length` header, so it holds when no length is declared.
- Because `readCappedBytes` accepts any async iterable, it also works with Node's `IncomingMessage`, not just fetch.
- Pair it with `redirect: 'error'`, as the module doc says. The cap only limits size and does not stop a redirect to another host.
