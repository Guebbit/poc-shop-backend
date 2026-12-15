---
source: tests/unit/scripts/contracts/asyncapi-webhook-events.test.ts
source_sha256: b6680c22584471f52a6bbfa7f2d6c6e2562452937a9ca30044ae70066e015f83
context_sha256: e24a9d21dff0e0d0a9902933d228af5c97c6eb30fb669e1adfa871040c701dfc
generated_at: 2026-12-14T16:38:18.391079+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/asyncapi-webhook-events.test.ts

## Purpose
Unit tests for the AsyncAPI webhook-event helpers in `scripts/contracts/asyncapi-webhook-events.ts`. They check that fragment discovery matches the modules on disk and that event-name aggregation behaves consistently with the fragment contents.

## Key elements
- **`webhookEventFragments` suite**: maps each returned fragment path to its owning directory (the second-to-last path segment). It asserts the sorted owners equal `modulesWith(MODULES_ROOT, 'asyncapi.webhooks.yaml')`, so every module shipping that file is found.
- **`webhookEventNames` suite**: parses the first fragment with `yaml` and reads its `channels` keys. It asserts:
  - the returned names begin with those channels, in fragment order;
  - names are unique (no duplicates);
  - the list includes `'note.published'`.

## Relationships
- Tests `webhookEventFragments` and `webhookEventNames` from `scripts/contracts/asyncapi-webhook-events.ts`.
- Uses `MODULES_ROOT` and `modulesWith` from `scripts/modules-on-disk.ts` as an independent view of which modules have a webhook fragment file, used as the expected value.

## Notes
- The first test sorts owners (`toSorted()`) before comparing, so it does not check the order of fragments returned.
- The second test relies on fragment order, since it treats the first fragment's channels as the prefix of the name list.
- The hard-coded `'note.published'` expectation will fail if that event is removed or renamed.
