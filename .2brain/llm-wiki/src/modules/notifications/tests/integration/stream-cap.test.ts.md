---
source: src/modules/notifications/tests/integration/stream-cap.test.ts
source_sha256: bf211b1d63fce348f409f79dbef14d61f3084c455a6a270d2b093cdd551a0579
context_sha256: fc15a838edeb30fb04b76a251be22cd5f9ba7c8f583d29ec225b66a5920c7406
generated_at: 2026-12-14T13:11:19.489963+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/stream-cap.test.ts

## Purpose
Integration test for the cap on held live notification streams (`GET /notifications/stream`), exercised through the real route over a real socket. It checks that an account past its share is refused with a 429 and a wait, that a closed stream frees its slot, and that a process-wide ceiling answers 503. The module doc says nothing else limits an account holding streams open, because the request limiter counts opens and never holds.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `listening` (set in `beforeAll` via `listen()`): the app on a real socket, so streams stay open while the test reads them. `afterAll` closes all connections and the server.
- `held`: the raw `IncomingMessage` responses a test has opened. `afterEach` destroys them and waits via `eventually` until `openStreamCount() === 0`, so the module-level count starts empty for the next test.
- `sessionCookie(username)`: creates a `customer` user with `createUser`, logs in through `POST /account/login`, and returns a `__Host-session=...` cookie string. The test comment calls it the only credential an `EventSource` can carry.
- `Opened`: the status and headers read off an open attempt.
- `openStream(cookie)`: uses `http.get` against `/notifications/stream` with the cookie. It resolves as soon as headers arrive, pushes the response onto `held`, and leaves the stream open.
- Tests:
  - With `NODE_SSE_MAX_STREAMS_PER_USER=2`, the third open gets 429 with `retry-after` >= 1. Destroying one stream frees a slot, and a reopen then gets 200.
  - With the per-user cap at 1, a second account's stream still opens (200), so one account is not charged for another's streams.
  - With `NODE_SSE_MAX_STREAMS=1`, a second account's open gets 503 with `retry-after` >= 1.

## Relationships
- `src/modules/notifications/services/stream.ts`: provides `openStreamCount()`, the module-level open-stream count the test polls to confirm slots are released and the count is reset.
- `src/modules/users/tests/factories.ts`: supplies `createUser` and `PLAIN_PASSWORD` for creating accounts and logging in.
- `tests/support/http.ts`: supplies `api()` (used for login) and `listen()` (real-socket server).
- `tests/support/cookies.ts`: `setCookie` reads the session cookie from the login response.
- `tests/support/environment.ts`: `setEnvironment` sets the `NODE_SSE_MAX_STREAMS_PER_USER` and `NODE_SSE_MAX_STREAMS` limits per test.
- `tests/support/eventually.ts`: `eventually` polls until stream-count conditions hold.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database setup.
- `tests/support/api.ts`: listed as a graph neighbor, but this file does not import it directly.

## Notes
- Streams must be destroyed after each test. Otherwise the module-level count leaks into later tests, which is why `afterEach` waits for it to reach 0.
- The tests use a real HTTP socket, not the in-process `api()` client, because the stream has to stay open while it is read.
- Only status and headers are checked. The stream body is never read.
