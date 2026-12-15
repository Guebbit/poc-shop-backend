---
source: jest.sequencer.zammad.js
source_sha256: 2596587112e3e19cb54c02d08dbe4727f82f6844f06e7a556c52f5bec002de8b
context_sha256: 076d78fb62e52af84d86bdc2389bb08ad9275b25c229edb58206f4c75c2bbf62
generated_at: 2026-12-14T09:57:57.692652+00:00
model: claude-code:claude-sonnet-5-5
---

# jest.sequencer.zammad.js

## Purpose
A custom Jest test sequencer for `jest.config.zammad.js`. It fixes the order in which test files run: the adapter contract first, then the journeys, and the GDPR file last. The GDPR file's retention case files a deletion for everything older than its shifted clock. That covers every ticket the earlier files created, so it has to run after they finish.

## Key elements
- `ORDER`: the fixed list of file-name stems, `['adapter.contract', 'journeys', 'gdpr']`.
- `rank(test)`: returns the index of the first `ORDER` entry whose `/<name>.` appears in `test.path`. Unlisted files get `ORDER.length`, so they sort after all listed files.
- `ZammadSequencer`: extends Jest's default `Sequencer` from `@jest/test-sequencer`. Its `sort(tests)` returns a new array (via `toSorted`) ordered by rank, with ties broken by `path.localeCompare`.
- Export: `module.exports = ZammadSequencer` (CommonJS).

## Relationships
`src/infrastructure/persistence/create-repository.ts` is the only listed graph neighbor. The sequencer does not import it or reference it in code. The file only handles ordering of test files, so any link is indirect, through whichever tests exercise that module.

## Notes
- Matching is a substring test on the path, `/${name}.`. A file counts as listed only if its name is exactly one of the stems followed by a dot (for example, a file named `gdpr.` plus an extension).
- Files not listed in `ORDER` run after `gdpr`, sorted by path. They do not run before it.
- `Array.prototype.toSorted` needs Node 20 or later.
- Only `sort` is overridden. Everything else comes from Jest's default sequencer.
