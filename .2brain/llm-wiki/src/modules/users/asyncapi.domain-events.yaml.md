---
source: src/modules/users/asyncapi.domain-events.yaml
source_sha256: 9799a687fea91ec50ec82d5314d3ec615f851044af3be01a4b2db9460d01d020
context_sha256: 72905de9cfde2974d438b8127ec24684f026d50fb2ab2eb272332f92963eee36
generated_at: 2026-12-14T14:32:35.055827+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a standalone document) declaring the domain events the `users` module emits. Per its header, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only. It defines channels, send operations, message wrappers, and payload schemas for five user lifecycle events.

## Key elements
All channels use `x-transport: outbox`, and every operation has `action: send`.

- **`domain.user.setup_requested`** (`domainUserSetupRequested`): an admin created a user with no password and asked for one to be queued (see `userService.create`). `account` is the subscriber. Payload: `userId`.
- **`domain.user.deactivated`** (`domainUserDeactivated`): an admin banned an account (`active: true` → `false`), committed with the save that ended its sessions. `account` subscribes and purges one-time links. Payload: `userId`.
- **`domain.user.deletion_canceled`** (`domainUserDeletionCanceled`): staff restored an account scheduled for erasure. `account` drops the restore link and notifies the owner. Payload: `userId`, `canceledAt` (string, ISO). `canceledAt` is when it happened, not when the handler runs, and the erasure ledger dates its row by it.
- **`domain.user.erased`** (`domainUserErased`): an account was hard-deleted, committed in the erasure transaction. `users` is its own subscriber and asks the analytics provider to forget the account id (GDPR Art. 17). Payload: `userId`.
- **`domain.user.profile_changed`** (`domainUserProfileChanged`): a personal-data field was rectified. Payload: `userId` and `changed`, an array of `UserChangedField` enums (`username`, `email`, `phone`, `website`, `imageUrl`).
- **`components.messages`**: one `*DomainEvent` message per channel, each pointing at a matching `*DomainEventPayload` schema.
- **`components.schemas`**: all payloads are `type: object` with `additionalProperties: false`.

## Relationships
- `src/modules/users/asyncapi.webhooks.yaml`: the sibling contract fragment in the same module. This file's `profile_changed` description says a webhook carries the event (GDPR Art. 19); the webhook itself is not defined here.
- `src/modules/webhooks/module.ts`: the file doesn't reference it directly. No interaction is stated in the content.

## Notes
- The `profile_changed` payload carries field names only, never values, because the outbox row is kept and the delivery log is replayable.
- The `profile_changed` description says in-process listeners in other modules may act on it, in addition to the webhook.
- Several events are described as committed together with the state change that caused them, so each exists exactly when that change does.
- Message `$ref`s in operations use channel-scoped paths (`#/channels/<channel>/messages/<Name>`), while channels reference `#/components/messages/...`.
