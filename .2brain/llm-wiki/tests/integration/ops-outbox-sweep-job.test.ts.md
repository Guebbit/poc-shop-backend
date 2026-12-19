---
source: tests/integration/ops-outbox-sweep-job.test.ts
source_sha256: 019b871057fc9292d3ead9277fd1afaef39ba611aeefc4cbab7619527e853ae7
context_sha256: 2bee99042694f4bb1a8f4059ce37cedd7c8d869d695a52e8761092a8d1d426ad
generated_at: 2026-12-19T12:36:50.207073+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ops-outbox-sweep-job.test.ts

## Purpose
Integration test for the `sweep:outbox` backstop job, run the way `npm run job` runs it: the test registers nothing itself, and only `prepareJob` does the wiring. It checks that the backstop builds the buyer's `payment.succeeded` mail from a row the web process wrote, using the same copy the app uses. That means the admin's edited text, and the fallback language when the buyer's own language is switched off.

## Key elements
- **Mailer mock**: `enqueueEmail` is replaced with a `jest.fn()` (`mockEnqueueEmail`). The rest of the mailer module is the real one, so the copy and template names are built for real and only the send is doubled.
- **`sweepOutbox()`**: finds the `sweep:outbox` job in `appJobs`. It throws if the job isn't declared.
- **`settledWithRowPending(locale)`**: sets up the state a crash between commit and relay would leave.
  - It registers the payments checkout module, creates a user with the given locale and a product, creates an order, and pays it by card.
  - It then resets the `payment.succeeded` outbox row to `pending` with `nextAttemptAt` at epoch 0 and removes `publishedAt`.
  - Finally it calls `resetDomainEvents()` and clears the mock, to simulate a fresh process.
- **`paymentReceivedMails()`**: filters the mock's calls down to those using the `payments.payment-received` template.
- **Test cases**:
  - The mail subject uses the admin-edited `payments.email-received.subject` override ("Paid in full, thank you"), and the outbox row ends up `published`.
  - When the buyer's `it` locale is inactive, the subject falls back to "Payment received".
  - `prepareJob()` registers the mail templates, so `payments.payment-received` appears in `registeredTemplateNames()` after the directories were emptied.
  - If the job's `run` rejects, `runJobWork` rejects with the same error ("relay down"), so the runner can record the failure.

## Relationships
- `scripts/ops/prepare-job.ts`: supplies `prepareJob` (wiring) and `runJobWork` (execution). These are the units under test.
- `src/app/jobs.ts`: supplies `appJobs`, the declared jobs the test searches for `sweep:outbox`.
- `src/infrastructure/adapters/mailer.ts`: `enqueueEmail` is mocked here to observe sends.
- `src/infrastructure/adapters/template-registry.ts`: `registerTemplateDirectories` and `registeredTemplateNames` are used to empty and then check template registration.
- `src/infrastructure/i18n/index.ts`: `registerLocaleOverrideProvider` and `resetLocaleOverrides` are reset after each test.
- `src/infrastructure/i18n/overrides.ts`: a neighbor in the graph. The test reaches overrides through the i18n index and the locale repository, not by importing this file directly.
- `src/kernel/events.ts`: `resetDomainEvents` clears event wiring, to simulate a new process.
- `src/kernel/outbox.ts`: `outboxEventModel` is used to rewind and inspect rows, and `settleOutboxNudges` lets the initial relay finish.
- `src/modules/locales/repository.ts`: `localeEntryRepository` creates the admin copy override.
- `src/modules/locales/apps.ts`: `backendApp()` supplies the app the override is created under.
- `src/modules/locales/tests/factories.ts`: `givenLocale` creates the active or inactive locales.
- `src/modules/orders/index.ts`: supplies `orderService`, which the test uses to create the order.
- `src/modules/orders/services/index.ts`: a neighbor in the graph. The test does not import it directly and reaches the order service through the orders index.
- `src/modules/payments/module.ts`: `paymentsModule` is registered for checkout.
- `src/modules/payments/tests/factories.ts`: `payByCard` settles the payment.

## Notes
- Jest preloads translation files and templates for every suite, so the "dictionaries missing" case can't be reproduced here. The templates are emptied by hand, and the file's header says that deleting `needs` from the job declarations is the guard for the translation half.
- `setupTestDb()` is called at the top level and `seedStartingRates` runs before each test. The `afterEach` hook resets domain events and locale overrides and restores mocks.
