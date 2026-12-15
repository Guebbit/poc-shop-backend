---
source: tests/support/contract-data.ts
source_sha256: 23e1bfbbc3a32589d4cdbcd207b5d12c0dca038498eb587e03e8c21416c3a5b7
context_sha256: a69913d746b086fd661771128b47c2233c4f403f63d42afa4d859f566a05af69
generated_at: 2026-12-14T15:59:08.284093+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/contract-data.ts

## Purpose
A Zod-schema-driven payload generator for request bodies. It lets `tests/contract/request-contract.test.ts` check that the API honours its own contract for *any* legal input, and rejects inputs that break exactly one constraint. It is additive: deterministic tests should keep using each module's hand-written factories (for example `src/modules/notes/factories.ts`). It walks Zod v4 schemas in-repo and uses a hand-rolled PRNG, because third-party Zod generators lag zod majors and `@faker-js/faker@10` is ESM-only and can't load under the project's ts-jest CommonJS setup.

## Key elements
- `validPayload(schema)` — returns a payload that satisfies the schema.
- `invalidPayloads(schema)` — returns payloads that each violate exactly one constraint. Both entry points are described in the header; their bodies fall beyond the part of the file shown here.
- `resolveContractDataSeed()` — exported. Returns `RANDOM_DATA_SEED` if it is a finite number, otherwise a fresh random value.
- `createRandom(seed)` — Mulberry32 PRNG returning floats in [0, 1).
- `ensureSeeded()` — picks the seed once per process on first use and logs `[contract-data] seed=… (rerun with RANDOM_DATA_SEED=… to reproduce)` via `console.log`.
- Random helpers — `randomInt`, `randomAlpha`, `randomHex`, `randomWords` (3–6 words of 3–8 letters).
- Zod introspection:
  - `ZodDef` and `ZodCheckDef` model the slice of Zod's internal definition object that the generator reads.
  - `defOf` is the single place that reaches into the schema's internal definition.
  - `checksOf` unwraps the checks and also folds in a schema-level `pattern`, which custom string formats such as `stringFormat('decimal', /re/)` carry there.
  - `isOptionalField` treats `optional` and `default` as omittable. `nullable` is deliberately excluded.
  - `unwrapField` strips optional, nullable and default wrappers.
- `randomStringForFormat(format)` — generates strings for `email`, `url`, `datetime`, `date`, `uuid`/`guid`, and falls back to random words. Emails rotate through `EMAIL_SHAPES`: plus-tag, long TLD, subdomain and plain.
- `satisfyPattern(value, checks)` — replaces a value that fails a regex check with a sample from `sampleForPattern`. It throws if none exists.
- `clampStringLength` — pads with `x` to the minimum length or cuts to the maximum.

## Relationships
- `tests/contract/request-contract.test.ts` — the consumer of `validPayload` and `invalidPayloads`.
- `tests/support/stub.ts` — `asStub` is used by `defOf` to cast a schema to its internal definition shape.
- `tests/support/pattern-samples.ts` — `sampleForPattern` supplies known-good strings for regex constraints. A missing entry makes `satisfyPattern` throw and points the developer at `PATTERN_SAMPLES`.
- `tests/unit/support/contract-data.test.ts` — the unit tests for this module.
- `scripts/mutation/ci/cli.ts` — a graph neighbor, but the shown portion of the file doesn't reveal how it interacts with this module.

## Notes
- The PRNG is seeded once per process and never reseeded per call. Repeated calls in a file therefore yield different but reproducible values. Set `RANDOM_DATA_SEED` to replay a failure.
- `RANDOM_DATA_SEED` is deliberately the same name the paired frontend uses. The frontend's own `contract-data` file is a declared fork that is not kept in step. The two sides use separate PRNG streams, so the same seed does not produce the same values. The shared name only means a seed quoted in a failure report reads the same in both repos.
- `satisfyPattern` refuses to emit a value it knows is illegal. This is so a 422 from the endpoint is not mistaken for an endpoint bug when the real cause is a generator gap.
- `isOptionalField` counts `default` as optional. Otherwise `invalidPayloads()` would assert a 422 for omitting a field that the API accepts because it has a default.
- `datetime` and `date` values come from `new Date()`, so they follow the current time rather than the seed.
