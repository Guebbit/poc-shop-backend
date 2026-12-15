---
source: tests/unit/scripts/contracts/run-with-timeout.test.ts
source_sha256: 3fb509edaa9662cb4be1a369748e353d31a35ad6e06d8c4efc7467b21fa9b66b
context_sha256: fb89aeef9e7fceb1b6fbd9b61574032862e142ebfd63fd609752ae6102ac8030
generated_at: 2026-12-14T16:41:44.590151+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/run-with-timeout.test.ts

## Purpose
Unit tests for `runWithTimeout` from `scripts/contracts/run-with-timeout.ts`. They check that a hung child process is killed and reported with a descriptive timeout error, and that ordinary command failures are not disguised as timeouts.

## Key elements
- **`describe('runWithTimeout')`**: the only test suite in the file. It has two cases.
- **Timeout case**: runs `node -e 'setInterval(() => {}, 1000)'`, which never exits, with a 300 ms timeout. It asserts that the call throws `CommandTimeoutError`. A second call asserts that the message matches `/node -e setInterval.*300 ms/`, so the error must contain the command line and the timeout value.
- **Non-timeout failure case**: runs `node -e 'process.exit(3)'` with a 10,000 ms timeout. It asserts that the thrown error matches `/Command failed/`.

## Relationships
- Imports `CommandTimeoutError` and `runWithTimeout` from `scripts/contracts/run-with-timeout.ts`, the only module under test.
- The tests call the function with the signature `(command, args, options, timeoutMs)`. The third argument is passed as `{}` in both cases.

## Notes
- `runWithTimeout` is used synchronously. The tests wrap it in `expect(() => ...).toThrow`, with no `await`.
- The tests spawn real `node` child processes rather than mocking them. The timeout test takes at least about 300 ms per call, and it makes two calls, so it takes roughly 600 ms or more.
- The `/Command failed/` check in the second test doesn't assert the exit code (3). It only checks that the error is not a `CommandTimeoutError`-style message.
