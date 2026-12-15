---
source: tests/unit/infrastructure/adapters/logger-origin.test.ts
source_sha256: 0a491cc6e96e06437216f20c4d0f8c89f884349c94abb3c1627551c5565b367f
context_sha256: d7762dbd6bbf8f62f813f3ec9baa0597b3773da5b811b36632daa4be31f4face
generated_at: 2026-12-14T16:14:53.259361+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/logger-origin.test.ts

## Purpose
Unit test checking that both real loggers exported by the logger adapter include the host name next to the process id in each log line, using OpenTelemetry field names (`host.name`, `process.pid`). This makes it possible to tell which of several copies of a service behind a load balancer wrote a given line. The header comment points to `docs/operate/winston.md#field-names-in-the-log-line`.

## Key elements
- `describe('origin fields on the real loggers')`: the single suite. It uses the actual `logger` and `auditLogger`, not mocks.
- `it.each` over `['logger', logger]` and `['auditLogger', auditLogger]`: runs the same test body for each logger.
- Test body:
  - Spies on `winston.transports.Console.prototype.log` and mocks it to a no-op.
  - Calls `target.info('origin check')`.
  - Awaits a `setImmediate` tick, because winston hands the record to its transports later.
  - Takes the first call's first argument as the winston `info` object and restores the spy.
  - Parses the JSON string stored under `Symbol.for('message')`, which is the finished line a collector would read.
  - Asserts with `toMatchObject` that the line contains `'host.name': hostname()` (from `node:os`) and `'process.pid': process.pid`.

## Relationships
- Imports `logger` and `auditLogger` from `@infrastructure/adapters/logger` (`src/infrastructure/adapters/logger.ts`). That module's formatting and transport configuration is what is under test.
- Depends on `winston` directly, to spy on the Console transport that the loggers write through.

## Notes
- The assertion is on the formatted output at the transport, not on the logger's configuration. It therefore fails if the format stops adding these fields or if the logger has no Console transport.
- The spy is restored with `mockRestore()` right after reading the call, before parsing and asserting. If the first read fails, for example because no call was recorded, the restore has already run.
- `it.each` reuses the same `Console.prototype` spy approach per case, so each case installs and removes its own spy.
