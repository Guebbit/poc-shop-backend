---
source: tests/support/contract-data.ts
generated_at: 2026-12-19T12:39:51.425580+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/contract-data.ts

## Purpose
A Zod-schema-driven payload generator for request bodies. `tests/contract/request-contract.test.ts` uses it to check that the API honours its own contract for any legal input, rather than for one hand-written scenario. It is additive: deterministic tests should keep using each module's hand-written factories, such as `src/modules/notes/factories.ts`. It walks zod v4's `_zod.def` introspection surface in-repo instead of using `zod-fixture` or `@anatine/zod-mock`, because those lag zod majors. It uses a hand-rolled seeded PRNG instead of `@faker-js/faker`, because faker v10 is ESM-only and the project's ts-jest CommonJS setup can't load it.

## Key elements
- `validPayload(schema)` and `invalidPayloads(schema)` are the two documented entry points. `validPayload` produces a payload that satisfies the schema. `invalidPayloads` produces payloads that each violate exactly one constraint. Their bodies are not in the visible part of the file.
- `resolveContractDataSeed()` (exported) returns `RANDOM_DATA_SEED` if it is a finite number. Otherwise it returns a fresh random integer below 1e9.
- `createRandom(seed)` is a Mulberry32 PRNG that yields floats in [0, 1). It is not cryptographic.
- `ensureSeeded()` picks the seed once per process and prints `[contract-data] seed=… (rerun with RANDOM_DATA_SEED=… to reproduce)` with `console.log`. The seed is deliberately not reseeded per call.
- Random helpers: `randomInt`, `randomAlpha`, `randomHex` and `randomWords`. `randomWords` produces 3–6 short words, which is long enough to clear typical minimum-length rules.
- Zod v4 introspection:
  - `ZodCheckDef` and `ZodDef` type only the slices of zod's definitions the generator reads.
  - `defOf` is the single place that reaches `_zod.def`, via `asStub`.
  - `checksOf` collects a schema's checks and also picks up a schema-level `pattern`, which custom string formats such as `stringFormat('decimal', /re/)` use.
- `isOptionalField` treats `optional` and `default` as omittable. It deliberately does not treat `nullable` that way, because a nullable field must still be present.
- `unwrapField` recursively strips optional, nullable and default wrappers.
- `EMAIL_SHAPES` and `randomStringForFormat(format)` generate values for `email`, `url`, `datetime`, `date`, `uuid` and `guid`. Anything else gets random words. Emails cover a plus-tag, an 8+ character TLD and a subdomain. UUIDs are v4-shaped.
- `satisfyPattern(value, checks)` swaps in a known sample when a regex check fails. It throws if the pattern has no sample.
- `clampStringLength` pads with `x` to the minimum length or cuts to the maximum. It is partly visible. The rest of the file, including `buildValue`, is beyond what is shown.

## Relationships
- `tests/contract/request-contract.test.ts` is the consumer. It uses the generator to check the API against its request-body schemas.
- `tests/support/stub.ts` provides `asStub`, which `defOf` uses to cast a `ZodType` to its internal `_zod.def` shape.
- `tests/support/pattern-samples.ts` provides `sampleForPattern`, which `satisfyPattern` calls to get a legal value for a regex.
- `tests/unit/support/contract-data.test.ts` is the unit test for this module.
- `scripts/mutation/ci/cli.ts` is a graph neighbour. The visible content shows no direct interaction with it.

## Notes
- A failing run can be reproduced by rerunning with the printed `RANDOM_DATA_SEED`. The seed is shared per process, so repeated calls in one test file draw different but reproducible values.
- The `RANDOM_DATA_SEED` name matches the one the paired frontend reads, so a seed quoted in a failure report means the same thing in both repos. The frontend has its own declared fork of this file, pointed at its own Zod schemas and not kept in step. The two sides use separate PRNG streams, so one seed does not give them the same values.
- A missing pattern sample throws on purpose. The alternative is emitting an illegal "valid" payload, whose 422 would look like an endpoint bug. The fix is to add an entry to `PATTERN_SAMPLES` in `pattern-samples.ts`.
- Treating `default` as optional keeps `invalidPayloads()` from asserting a 422 for a missing field that the API legitimately accepts.
