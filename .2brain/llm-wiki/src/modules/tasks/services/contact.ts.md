---
source: src/modules/tasks/services/contact.ts
source_sha256: c6189942ea7105309517c985f9759f6228b3fb3b7e942cb1ff00f05364e69f80
context_sha256: 38e9bc75c477dec4616563adbd5ad75bf4202f77890df90a0752743504ea74ab
generated_at: 2026-12-14T14:25:35.238480+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/services/contact.ts

## Purpose
Handles creation of contact-form submissions as `contact` tasks. It stores the message, announces it as `task.opened` on the outbox in the same transaction, and provides the mail that carries the visitor's own words to the main support mailbox. It also screens for spam and can hand messages to an optional help desk port first.

## Key elements
- `submit(payload, subjectId?)`: what `POST /tasks` calls. It screens for spam, offers the message to the help desk port (`contactDelivery()`) when one is on, and falls back to a local task if none accepts. Resolves to `void`.
- `create(payload, subjectId?)`: basic mode, always available. It screens for spam, stores the task and announces it, and returns the `TaskDocument`. A help desk that gave up falls back to this.
- `mailMainMailbox(taskId, reminder?)`: queues an email to `supportEmail()` with the contact message. It sets `Reply-To` to the visitor, except in help desk mode (see Notes). It is a no-op if the task is missing, has no email, or isn't a contact task. Renders in the default locale. Queue failures are logged, not raised.
- `storeContactTask` (internal): in one `announceInTransaction`, creates the task (`source: visitor`, `kind: contact`, `routeSet: CONTACT_ROUTE_SET`, status from `initialTaskStatus(spam)`) and emits `TASK_OPENED` with `taskFactOf(created)`. Spam is stored closed at birth (`closedAt`, resolution `spam`, no `dueAt`) and announces nothing.
- `spamSignal` (internal): returns `'honeypot'` when `payload.website` is non-blank, `'email'` when `checkEmailPolicy` refuses the address, otherwise `undefined`. Honeypot wins if both fire.
- `contactDueAt` (internal): the due date is one calendar month (UTC) for `privacy` category requests (GDPR Art. 12(3)). Otherwise it is `NODE_TASKS_CONTACT_SLA_HOURS` hours after receipt.

## Relationships
- `src/infrastructure/adapters/antibot.ts`: `checkEmailPolicy` supplies the disposable-address verdict.
- `src/modules/tasks/contact-delivery.ts`: `contactDelivery()` gives the optional help desk port. `supportMailboxIsHelpdesk()` switches the mail variant.
- `src/kernel/outbox.ts`: `announceInTransaction` commits the task and its announcement row together.
- `src/infrastructure/persistence/create-repository.ts`: `toObjectId` converts `subjectId`.
- `src/infrastructure/persistence/normalize-email.ts`: normalises the sender's address.
- `src/modules/tasks/emails.ts`: `contactRequestEmail` and `contactWaitingEmail` build the mail content, and `ContactReminder` is the reminder type.
- `src/infrastructure/adapters/mailer.ts`: `enqueueEmail` queues the mail.
- `src/infrastructure/adapters/config.ts`: `supportEmail()` gives the destination mailbox.
- `src/infrastructure/i18n/index.ts`: `getDefaultLocale()` sets the mail's locale.
- `src/infrastructure/adapters/logger.ts`: logs mail queue failures.
- `src/modules/tasks/domain/index.ts`: `initialTaskStatus` and `CONTACT_ROUTE_SET`.
- `src/modules/tasks/config.ts`: `tasksConfig()` supplies the SLA hours.
- `src/domain-primitives/time.ts`: `HOUR_MS` and `oneCalendarMonthLaterUtc`.

## Notes
- Spam never shows: the bot still receives the normal `202`, with no visible refusal and no announcement.
- A honeypot catch never reaches the help desk port. An email-policy catch is offered with `suspectedSpam: true`, and if the port declines it is stored locally as spam.
- The `website` honeypot field is in the request contract but is never persisted.
- In help desk mode the mailbox gets a link-only mail (`contactWaitingEmail`) with no customer data and `noReplyTo: true`. The to-do exists only because the hand-over failed.
- Email threading is derived rather than stored. The first mail's `messageId` is `<task-<id>@<support domain>>`. A reminder uses `<task-<id>-<reminder>@domain>` with `inReplyTo` pointing at the first.
- `replyTo` is the bare normalised address only, so the visitor's free-text name never reaches a header.
