---
source: tests/unit/support/contract-data.test.ts
source_sha256: 59157d948a3cb9730d2581c7e42dff69afbf7cfae1250088142e76f3df97ea5b
context_sha256: 877eb7018d5184818128a58e00962ee476d8e58269fa1ba0bb41c23e5cb375c2
generated_at: 2026-12-14T16:52:39.427007+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/contract-data.test.ts

## Purpose
Unit test for the `format: email` branch of the payload generator in `tests/support/contract-data.ts`. A single email shape (`word@example.com`) would not resemble real inboxes, and an over-tight email regex could reject plus-tags or long TLDs without anyone noticing. This test checks that the generator actually produces every email shape it claims to, and that none of them are rejected by the schema.

## Key elements
- `SAMPLE_COUNT` (200): number of draws per test, chosen so a 4-way random pick almost certainly hits every shape at least once.
- Test "generates a plus-tag, an 8+ character TLD, and a subdomain": draws 200 emails via `validPayload` against `z.object({ email: z.email() })`. It asserts that at least one email:
  - contains `+`,
  - matches `/@[^.]+\.[a-z]{8,}$/` (a TLD of 8+ letters),
  - matches `/@(?:[^.]+\.){2}[a-z]+$/` (a subdomain).
- Test "never emits a value the schema itself rejects": for 200 draws, runs `schema.safeParse` on the generated email and expects success.

## Relationships
- Imports `validPayload` from `@tests/contract-data`, which maps to `tests/support/contract-data.ts`. It calls `validPayload<{ email: string }>(schema)` with a zod schema and reads back the `email` field. That generator is the only module under test here.

## Notes
- The shape-coverage assertions are probabilistic. They rely on 200 draws, so a smaller `SAMPLE_COUNT` or a change in how many shapes the generator picks from could make them flaky.
- `describe`, `it` and `expect` are used without imports, so the test runner must provide them as globals.
