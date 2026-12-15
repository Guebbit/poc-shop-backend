---
source: tests/broker/support/held-smtp.ts
source_sha256: a109a3c8809ae89cc1aebbb9995b408d36fde1c6472fe32c9e418584bbc83276
context_sha256: ffd3fbed40055c458588e5b399d2ffd11006d6d807e354675601622d7d8fdb4a
generated_at: 2026-12-14T15:16:42.116367+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/broker/support/held-smtp.ts

## Purpose
A fake SMTP server for tests that accepts a message body but withholds its final `250` reply until the test calls `release()`. This makes the worker's real email job (`worker.email.send`, nodemailer over `NODE_SMTP_HOST`) slow on purpose, so a test can send SIGTERM while a job is mid-flight. It needs no changes to `src/`.

## Key elements
- `HeldSmtp` (interface): the handle a test drives the server with.
  - `port`: the loopback port the server listens on.
  - `held()`: resolves once a message body has arrived and its `250` is being withheld. It resolves immediately if that already happened.
  - `release()`: sends every withheld `250` and answers any later mail at once.
  - `accepted()`: the count of messages whose `250` was written to a client still connected.
  - `stop()`: destroys all open sockets and closes the listener.
- `startHeldSmtp()`: starts a `net` server on `127.0.0.1` with an OS-picked port (`listen(0)`) and resolves with a `HeldSmtp`.
- `END_OF_DATA`: the `\r\n.\r\n` terminator that ends a DATA body.
- Per-connection session logic:
  - Sends a `220` greeting.
  - Buffers incoming bytes, decoded as latin1, and splits them into command lines or a DATA body.
  - `handleCommand` covers EHLO/HELO (advertises `AUTH PLAIN`), AUTH (inline or with a `334` challenge, always accepted), DATA (`354`) and QUIT (`221`, then ends the socket). Any other command, including MAIL, RCPT, RSET and NOOP, gets `250 OK`.

## Relationships
- `tests/broker/worker-shutdown.test.ts` is the consumer. It starts this server, waits for `held()`, sends SIGTERM to the worker, then calls `release()` and checks `accepted()`.
- `tests/support/zammad-stub.ts` is a neighbor in the dependency graph. This file does not reference it in the code shown.

## Notes
- After `release()`, later mails (for example a redelivery) are answered immediately rather than withheld.
- `accepted` only counts a message if the socket is still writable when the answer is sent. A client that gave up on the connection is not counted as accepted.
- Socket errors are swallowed, since a client dropping mid-session (the SIGKILL path) is not a test failure.
- There is no TLS. The server relies on the port not being 587 or 465, so nodemailer does not ask for it.
- AUTH must be advertised in EHLO because nodemailer refuses to send credentials that were never offered.
- Only the SMTP commands needed for a single nodemailer send are implemented. Credentials are not checked.
