---
source: scenarios/flows/loopback.ts
source_sha256: a23ad7f80f776f97c0021b3256cb213e3fc498165bf86c459d087180c6b9f80e
context_sha256: f6c2c5933c56231a5072696429559351d6e7ba736a2f28983fc39562b1d4d335
generated_at: 2026-12-14T10:04:19.778039+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/flows/loopback.ts

## Purpose
Provides a throwaway HTTP listener for driving the Express app over real HTTP without publishing a port. It exists for moments when the app isn't otherwise listening: the demo profile drives its flows before the real server binds `NODE_PORT` (so the paired frontend's readiness probe never sees a half-built shop), and some callers have no server at all.

## Key elements
- `withLoopbackServer<T>(app, drive)` — the only export. Calls `app.listen(0, '127.0.0.1')`, waits for the listening callback, reads the assigned port, and builds `http://127.0.0.1:<port>`. It then runs `drive(baseUrl)`, closes the server, and returns whatever `drive` resolved to.
  - If `drive` rejects, the server is still closed and the original error is rethrown.
  - Listen-time `error` events reject the returned promise.

## Relationships
- `scenarios/index.ts` is a graph neighbor, but the provided content does not show how it uses this module.
- `package.json` is a graph neighbor only. The file imports just the types `Express` (from `express`) and `AddressInfo` (from `node:net`), both type-only.

## Notes
- Port `0` lets the OS pick a free port. Binding to `127.0.0.1` keeps the server off other interfaces, which matters because the demo profile serves unauthenticated `/__test/*` routes and the server lives only for one seed.
- `app.listen()` creates a new `http.Server` on each call, so this never collides with the app's real server.
- The `address() as AddressInfo` cast is safe because `listen(0, host)` never yields a UNIX socket.
- `close()` resolves when `server.close` calls back. It does not force-close open connections, so a lingering keep-alive connection could delay the close.
