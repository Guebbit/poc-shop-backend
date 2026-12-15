---
source: tests/integration/erasure.test.ts
source_sha256: bcdeec366d7f15c147f8d9ec9d7d3cde8a9021a145180ea10492cd6a969adef9
context_sha256: eacee55466497fc3cdf7c8f5dda99b55c4d3ae21e158d2cf057062ec63c8a0d1
generated_at: 2026-12-14T15:37:58.194291+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/erasure.test.ts

## Purpose
Integration test that verifies the "right to erasure" for everything except the shop (notifications, tasks, orders). After a scheduled self-deletion has been purged, no database collection may still reference the account, except collections the law lets the app keep. The shop's half, and the hard delete of an account that has bought, lives in `tests/integration/erasure-shop.test.ts`.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `beforeEach` — registers the modules via `registerModules`: account, users, webhooks, locales, notes, access, api-keys.
- `afterEach` — calls `resetDomainEvents()`.
- Single test, "leaves no collection naming the account, except the ones the law keeps". It does the following:
  1. **Seeds** a verified `support` user (`full-life@example.com`) with a session, a password reset token, a note, an API key (minted via `mint` with an admin caller), a webhook subscription, and two note translations. One translation is attributed to the user. The other, in `it`, has no staff pointer, so only the note id names it.
  2. **Asserts the seeds landed.** `collectionsNaming([...])` must include `apikeys`, `notes`, `memberships`, `sessions`, `translations`, `verificationtokens` and `webhooksubscriptions`.
  3. **Schedules the deletion** with `accountService.scheduleAccountDeletion`, then backdates `purgeAt` to the past.
  4. **Purges** with `accountService.purgeScheduledDeletions()` and expects `purged === 1` and the user gone.
  5. **Sweeps.** It re-runs `collectionsNaming` with the lowercased user id, the email and the note id. Every collection still returned must be a key of `KEPT_BY_LAW`.

## Relationships
- `@kernel/registry` (`registerModules`) and `@kernel/events` (`resetDomainEvents`) provide the per-test wiring and cleanup.
- Registers the modules `access`, `account`, `api-keys`, `notes`, `locales`, `users` and `webhooks`, so the purge cascade can reach their collections.
- `@modules/account/services` (`accountService`) provides schedule and purge. `@modules/account/tests/factories` provides `plantSession` and `plantToken`.
- `@modules/notes/tests/factories` (`createNote`) and `@modules/users/tests/factories` (`createUser`, `userRepository`) create the seed data.
- `@modules/api-keys/services/api-keys` (`mint`) creates the API key. It uses `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant` and `permissionsOfRole` from `@kernel/permissions` to build the caller.
- `@modules/locales/repository` (`translationRepository`) writes the translations.
- Webhook seeding uses `webhookSubscriptionRepository` and `mintRingSecret`.
- `@tests/erasure-sweep` supplies `collectionsNaming` and `KEPT_BY_LAW`, the sweep and the allow-list.

## Notes
- The test asserts the seeds exist before the purge. This means an empty result afterwards proves the cascade worked, not that nothing was written.
- The deletion grace period is bypassed by backdating `purgeAt` directly via `userRepository.updateMany`.
- The sweep searches for the lowercased user id, the email, and the note id. The note id is needed to catch translations that don't point at the user.
- `TEST_TENANT_ID` is used for the webhook subscription, while the API key caller uses `DEPLOYMENT_TENANT_ID`.
