---
source: tests/unit/scripts/tool.test.ts
source_sha256: 043ac072536b387880cb08efb24ed8e72838a6ff487089bf0b15e49c7ff45bf1
context_sha256: c480a5bf8daab59c7b31df93a0282ba8f7924be374d95cb3eb3dfcc21e4e206c
generated_at: 2026-12-14T16:52:00.001530+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/tool.test.ts

## Purpose
Unit tests for the `npm run tool` dispatcher (`scripts/tool.ts`), exercised through its real entry point. The script does its work on import, so each test reloads it in isolation. The tests cover the bare-call tool listing, argument forwarding to a tool, and how an unknown name or a stray `--` ends. Real tools are replaced by a stand-in that records its arguments.

## Key elements
- `mockToolArguments`: a `jest.fn` that records `process.argv.slice(2)` each time the stand-in tool is imported.
- `jest.mock('../../../scripts/ops/check-config', …)`: makes `config:check` the stand-in tool. It uses an inline factory because `jest.mock` is hoisted above the consts.
- `runTool(...args)`: sets `process.argv` to `['node', 'scripts/tool.ts', ...args]`. It then imports the script inside `jest.isolateModulesAsync` so it runs fresh each time.
- `mockLog`, `mockError`, `mockExit`: silenced spies on `console.log`, `console.error` and `process.exit`. They are set in `beforeEach`. `process.exit` never really exits.
- `afterEach`: restores `process.argv` and all mocks.
- Test cases in `describe('npm run tool')`:
  - **Listing:** with no name, it prints one line per tool with the first line of its file header. The test expects 11 tool lines, checks each known tool name, and expects no exit.
  - **Missing file:** a tool whose file is absent is dropped from the list. The test stubs `fs.existsSync` to hide `generate-seed-images`, so `scenario:images` disappears and `scenario:tls` stays.
  - **Argument forwarding:** `config:check --dry-run --since 2026-01-01` hands the tool only `['--dry-run', '--since', '2026-01-01']`, without the tool name.
  - **Bare `--`:** a bare `--` after the name exits with code 1 and an error containing "Drop the extra --". The tool is not run.
  - **Unknown name:** it exits with code 1 and an error `Unknown tool "no-such-tool". Known: …` that includes the tool list. The tool is not run.

## Relationships
- `scripts/tool.ts`: the module under test. It is imported dynamically on every run, and the test checks its console output, its exit calls, and the arguments it passes to the tool.
- `tests/support/eventually.ts`: imported as `@tests/eventually`. The forwarding test uses `eventually` to wait until the stand-in tool has been imported and has recorded its arguments.

## Notes
- The expected count of 11 tool lines and the hard-coded tool names must be updated when tools are added to or removed from the dispatcher's map. The test comment says a wrong path would drop a line with no other symptom.
- `scripts/ops/check-config` is the only tool mocked. Other tools are listed by file existence and header, and are not run here.
- The spec references `docs/reference/package-scripts.md#tools`.
