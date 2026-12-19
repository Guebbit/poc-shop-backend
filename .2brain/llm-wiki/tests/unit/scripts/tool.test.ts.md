---
source: tests/unit/scripts/tool.test.ts
source_sha256: b7b74b048cd852533adc22100fed12414d66c6dfbe7ce13ae96493d88524147b
context_sha256: c480a5bf8daab59c7b31df93a0282ba8f7924be374d95cb3eb3dfcc21e4e206c
generated_at: 2026-12-19T12:51:26.758268+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/tool.test.ts

## Purpose
Unit tests for the `npm run tool` dispatcher (`scripts/tool.ts`), exercised through its real entry point. The script does its work on import, so each test re-imports it in isolation. The tests cover the listing printed by a bare call, how arguments reach a tool, and how an unknown name or a stray `--` ends. The tools are replaced by a stand-in that records its arguments.

## Key elements
- `mockToolArguments`: a `jest.fn` that records `process.argv.slice(2)` each time the stand-in tool is imported.
- `jest.mock('../../../scripts/ops/check-config', ...)`: the stand-in for the `config:check` tool. It uses an inline factory because `jest.mock` is hoisted above the consts.
- `runTool(...args)`: sets `process.argv` to `['node', 'scripts/tool.ts', ...args]`. It then imports `scripts/tool` inside `jest.isolateModulesAsync`, so the script re-runs on every call.
- `beforeEach` / `afterEach`: silence and spy on `console.log` (`mockLog`), `console.error` (`mockError`) and `process.exit` (`mockExit`, which never really exits). They reset the tool mock, restore `process.argv` and call `jest.restoreAllMocks()`.
- Test cases:
  - A bare call lists all 12 tools, one line each. Each line shows the first line of the tool's file header, for example `config:check  Judge the environment and exit`. `exit` is not called.
  - A tool whose file is missing is left off the list. The test stubs `fs.existsSync` to hide the `generate-seed-images` file, so `scenario:images` disappears and `scenario:tls` stays.
  - `config:check --dry-run --since 2026-01-01` hands the tool only `['--dry-run', '--since', '2026-01-01']`, without the tool name.
  - `config:check -- --dry-run` exits with code 1 and prints an error containing "Drop the extra --". The tool is never loaded.
  - `no-such-tool` exits with code 1 and prints `Unknown tool "no-such-tool". Known: ...`, followed by the tool list. The tool is never loaded.

## Relationships
- `scripts/tool.ts`: the system under test, imported dynamically in `runTool`. It is the dispatcher and the map of tool names to files.
- `tests/support/eventually.ts`: provides `eventually` (imported as `@tests/eventually`). The argument-passing test uses it to wait until the stand-in tool has been imported.
- `scripts/ops/check-config`: mocked, but not a graph neighbor. It stands in for `config:check`.

## Notes
- The listing test asserts 12 tool lines and checks each name. A wrong path in the tool map would drop that tool's line with no other symptom.
- Only `config:check` is mocked. The other tools are never run, because the listing only reads their file headers.
- The `--` test relies on the dispatcher calling `process.exit(1)` (mocked here). Whether the dispatcher stops after the call is not visible from this file.
- Docs reference: `docs/reference/package-scripts.md#tools`.
