---
source: tests/unit/infrastructure/config/ops-rules-schemas.test.ts
source_sha256: 2ba5ec9aee7a1d8b7a3dab07abd407c31ad942cfe7681bc5874769cff4fdff13
context_sha256: af98d32c4a1b095b2c2f0c9dd1b552c5347ef3386d3417b8457826a4a939b8ae
generated_at: 2026-12-14T16:19:16.398989+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/ops-rules-schemas.test.ts

## Purpose
Unit tests for the Zod schemas that validate the ops rules YAML files (`jobs`, `metrics`, `images`, `outbox`, `defaults`, `step-up`). They check two things: that each schema refuses specific bad inputs, and that the committed YAML files parse successfully against their schemas. The actual values in those files are pinned by the code that uses them, not here.

## Key elements
- `yamlOf(relative)`: reads a repo-relative file under `REPO_ROOT` and parses it with `yaml`.
- `job`, `counter`: valid fixtures that tests spread and then break one field at a time.
- `images(formats)`: helper that wraps formats in `{ images: { thumbnailVersion: 'v1', formats } }`.
- **Committed files** (`it.each`): `shared/rules/{jobs,metrics,images,outbox,defaults}.yaml` and `shared/authorization-keys.generated.yaml` must satisfy `jobsSchema`, `metricsSchema`, `imagesSchema`, `outboxSchema`, `defaultsSchema` and `stepUpDocumentSchema` respectively.
- **`jobsBlockSchema`**:
  - Accepts a job keyed by its handle.
  - Refuses names that are not lowercase `reap:`-prefixed with a suffix (`clean:things`, `reap:Things`, `reap:`).
  - Refuses malformed cron schedules (`'5 2 * * '`, `'5 2 * *'`, `daily`).
  - Accepts step and list cron fields (`*/5 1,2 * * 1-5`).
  - Refuses unknown fields, because behaviour belongs in code.
  - Accepts `staleAfter` as a positive integer (`1800`) or `'none'`. Refuses `0`, negatives, fractions, `'off'`, `'1800'` and `null`.
- **`metricsSchema`**:
  - Counters must end in `_total`; gauges may carry that suffix.
  - Histograms require `buckets`, and other kinds must not have them.
  - A duration histogram must be in seconds (`request_duration_seconds` is accepted; a name ending in a different unit is refused).
  - Refuses help text that is too short.
  - Refuses duplicate metric names.
- **`imagesSchema`**: refuses a MIME type listed twice, either as a type or as another format's alias, and refuses bytes outside 0–255.
- **`outbox`, `defaults`, `step-up`**: refuse zero or fractional numbers (outbox `retentionDays: 0`, step-up `critical: 1.5`) and an unknown step-up tier (`trivial`).

## Relationships
- Imports the schemas under test from `src/infrastructure/config/shared-rules/`: `defaults.ts`, `images.ts`, `jobs.ts` (`jobsSchema`, `jobsBlockSchema`), `metrics.ts`, `outbox.ts` and `step-up.ts` (`stepUpDocumentSchema`).
- Imports `REPO_ROOT` from `tests/support/paths.ts` (alias `@tests/paths`) to locate the committed YAML files.
- `metrics-http.ts` and `security-events.ts` in `src/infrastructure/observability/` are not imported here. They are graph neighbors, presumably the consumers of the metrics and step-up rules.

## Notes
- The `defaultsSchema` appears only in the committed-file check, with no negative cases.
- The `metricsSchema` duration test defines a local `parse` that shadows the imported `yaml` `parse`. This is harmless, since it is scoped to that test.
