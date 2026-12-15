---
source: src/modules/tasks/tests/unit/schema-contract.test.ts
source_sha256: e1a4c53ef8d46547bdf4d506b47c8d27ace8f71836565694e19c16c84071e05b
context_sha256: 265aecd496400c35422741f6f5e162b73a2d1f241fedcfe379956dd3d8e6fa3a
generated_at: 2026-12-14T14:31:41.190302+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/schema-contract.test.ts

## Purpose
Unit test that pins the contract of `taskSchema` (the Mongoose-style schema for tasks, which originate from a contact form). It records the decisions about who can reach operators: a reply address, subject and message are needed, while name is optional. It also locks down status enum/defaults, indexes, and TTL/retention behavior.

## Key elements
- `RETENTION_SECONDS` — retention window computed from `currentEnvironment().NODE_TASKS_RETENTION_DAYS` (fallback 730 days) converted to seconds. It is used so the TTL assertions follow the configured policy rather than a literal.
- Required fields test — `requiredPaths(taskSchema)` must equal `['message', 'routeSet', 'subject']`. `email` is not schema-required (the service requires it only for visitor tasks), and `routeSet` is always required.
- Optional name test — `name` must not be required.
- Operator-side fields test — `respondedAt` and `closedAt` have no default, so incoming tasks aren't marked as answered or closed.
- Status test — the `status` enum equals `Object.values(TaskStatus)` and defaults to `TaskStatus.new`.
- Index list test — `indexSpecs` must match an exact list of 10 indexes. It covers the operator queue, the reminder sweeps (`status+dueAt`, `routeSet+status+dueAt`), lookups by `email`, `eventIds`, `subjectId`, `assigneeId` and `openKey`, and the retention TTLs.
- Timestamps test — `optionsOf(taskSchema).timestamps` is `true`.
- Index options test — `indexOptionSpecs` must match an exact list:
  - `closedAt_1` and `createdAt_1` carry `expireAfterSeconds=RETENTION_SECONDS`. `createdAt_1` is additionally limited by a partial filter on `source: "visitor"`.
  - `openKey_1` is unique and partial.
  - `tasks_spam_ttl` expires after a fixed 2592000 s (30 days) with a partial filter on `resolution: "spam"`.
  - Several other indexes are partial on `$exists`.
- Ascending TTL test — `closedAt_1: closedAt+1` must exist in `indexSpecs`.

## Relationships
- `@modules/tasks/model` — supplies `taskSchema`, the only subject under test.
- `@types` (`src/types/index.ts`) — supplies the `TaskStatus` enum used to check the status enum and default.
- `@tests/schema` (`tests/support/schema.ts`) — supplies the schema introspection helpers: `requiredPaths`, `defaultOf`, `enumOf`, `optionsOf`, `indexSpecs`, `indexOptionSpecs`.
- `@infrastructure/config/store` — `currentEnvironment()` provides `NODE_TASKS_RETENTION_DAYS`, so the test follows the same configuration the model reads.

## Notes
- The index lists are sorted and compared as exact arrays, so adding, removing or changing any index fails the test.
- The comments say MongoDB honors `expireAfterSeconds` only on a single-field ascending index. A descending `closedAt` appears in the compound queue index, and confusing the two would produce a TTL that never deletes anything.
- The test header calls the model's retention default 730 days, and the test duplicates that fallback, so the two must stay in sync.
- The spam TTL is hard-coded at 30 days and is independent of `NODE_TASKS_RETENTION_DAYS`.
