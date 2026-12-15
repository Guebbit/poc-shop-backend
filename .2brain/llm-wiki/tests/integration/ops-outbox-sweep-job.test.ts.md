---
source: tests/integration/ops-outbox-sweep-job.test.ts
source_sha256: a88bffe378b766a1f01b77a5eb712cd7d46dfaa9e4591b66705ca3f6e724406a
context_sha256: 2bee99042694f4bb1a8f4059ce37cedd7c8d869d695a52e8761092a8d1d426ad
generated_at: 2026-12-14T15:44:06.642264+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ops-outbox-sweep-job.test.ts

## Purpose
Integration test for the `sweep:outbox` backstop job, run the way `npm run job` runs it: the test registers nothing itself and relies only on what `prepareJob` installs. It checks that a `payment.succeeded` outbox row left pending by the web process is turned into a buyer mail using the same copy the app would use: the admin's edited text, and the fallback language when the buyer's own language is switched off.

## Key elements
- `mockEnqueueEmail`: a jest mock of `enqueueEmail` from the mailer adapter. Only the send is doubled; the mail build (copy, template names) runs for real.
- `setupTestDb()` and an `afterEach` that calls `resetDomainEvents`, clears the locale override provider, calls `resetLocaleOverrides`, and restores mocks.
- `sweepOutbox()`: finds the `sweep:outbox` job in `appJobs` and throws if it isn't declared.
- `settledWithRowPending(locale)`: creates a user, product and order, pays by card, and waits for `settleOutboxNudges`. It then resets the outbox row to `pending` with `nextAttemptAt` set to epoch 0 and no `publishedAt`. This simulates a crash between commit and relay. It also resets domain events and clears the mock to mimic a fresh process.
- `paymentReceivedMails()`: filters the mock calls for the `payments.payment-received` template.
- Test cases:
  - The mail subject uses the admin-edited locale entry ("Paid in full, thank you"), and the outbox row ends up `published`.
  - With the buyer's `it` locale inactive, the subject is the fallback "Payment received".
  - `prepareJob` registers the mail templates, so `payments.payment-received` appears in `registeredTemplateNames()` after the registry was emptied.
  - When the job's `run` rejects (`relay down`), `runJobWork` rejects with the same error.

## Relationships
- `scripts/ops/prepare-job.ts`: provides `prepareJob` (the setup under test) and `runJobWork` (the runner that executes a job).
- `src/app/jobs.ts`: supplies `appJobs`, from which the `sweep:outbox` declaration is looked up.
- `src/infrastructure/adapters/mailer.ts`: `enqueueEmail` is mocked here, and the rest of the module is kept real via `requireActual`.
- `src/infrastructure/adapters/template-registry.ts`: `registerTemplateDirectories` and `registeredTemplateNames` are used to empty and inspect the template registry.
- `src/infrastructure/i18n/index.ts`: `registerLocaleOverrideProvider` and `resetLocaleOverrides` are used for cleanup.
- `src/infrastructure/i18n/overrides.ts`: no direct reference in the file, but it is a graph neighbor of the override mechanism.
- `src/kernel/events.ts`: `resetDomainEvents` clears handlers to simulate a new process.
- `src/kernel/outbox.ts`: `outboxEventModel` is used to rewrite and inspect rows, and `settleOutboxNudges` waits for pending nudges.
- `src/modules/locales/apps.ts`: `backendApp()` supplies the app for the admin-edited entry.
- `src/modules/locales/repository.ts`: provides the locale entry repository used to create the admin-edited copy.
- `src/modules/locales/tests/factories.ts`: `givenLocale` sets up the active and inactive locales.
- `src/modules/orders/index.ts`: provides the order service used to create the order.
- `src/modules/orders/services/index.ts`: a graph neighbor of the orders module; not referenced directly in the file.
- `src/modules/payments/module.ts`: `paymentsModule` is registered via `registerCheckoutModules`.
- `src/modules/payments/tests/factories.ts`: `payByCard` settles the payment.

## Notes
- Jest preloads translation files and templates for every suite, so "dictionaries missing" can't be reproduced here. The templates are emptied by hand in one test. According to the header comment, deleting `needs` from the job declarations is the guard for the translation half.
- The `rejects` test builds a job copy with a failing `run`, so it checks the runner's failure propagation rather than the real relay.
