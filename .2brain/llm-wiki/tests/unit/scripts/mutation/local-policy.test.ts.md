---
source: tests/unit/scripts/mutation/local-policy.test.ts
source_sha256: a2a9d9d65ef009d05cfc590caacdeb00738591b174aa34f92316aeb52333a544
context_sha256: 5f9cc471c92dccd81834e9ec900853366865cd61ab3b3f86711383017725b4d7
generated_at: 2026-12-14T16:47:31.501858+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/mutation/local-policy.test.ts

## Purpose
Unit tests for `selectShards` from `scripts/mutation/local-policy.ts`, which decides which mutation-testing shards a sharded sweep runs next, resuming where a previous evening stopped. The tests treat it as pure input/output; the CLI wrapper (`run-shards.ts`) is deliberately left untested.

## Key elements
- `shards(...names)` — local helper that builds `Shard[]` from names only (`mutate` is `<name>.ts`, `lines` is `100`; the tests never read these).
- `describe('selectShards')` with five cases:
  - Runs only shards not already in `completed`; the recorded ones are returned in `done`.
  - `limit` caps `run` to the first N outstanding shards, in order.
  - `only` narrows `run` to the named shards.
  - `force` re-runs recorded shards and leaves `done` empty.
  - `only` naming an already-recorded shard gives an empty `run`, with that shard in `done`.

## Relationships
- Imports `selectShards` from `scripts/mutation/local-policy.ts`, the unit under test.
- Imports only the `Shard` type from `scripts/mutation/sharding.ts`, to type the fixtures. It does not exercise sharding logic.

## Notes
- The options object has `completed` (required), plus optional `limit`, `only` and `force`. The test titles tie these to the CLI flags `--limit`, `--only` and `--force`.
- Assertions compare shard names only, via `.map(({ name }) => name)`, and rely on order being preserved.
