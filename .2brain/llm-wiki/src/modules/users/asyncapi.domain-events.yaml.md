---
source: src/modules/users/asyncapi.domain-events.yaml
source_sha256: 9799a687fea91ec50ec82d5314d3ec615f851044af3be01a4b2db9460d01d020
context_sha256: bc6b3688b3f5a8207a6e541808a2217e1df17f8965f4509a1c1e64c12de90a86
generated_at: 2026-12-19T12:21:54.238124+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the `users` module emits. It is merged into the backend-only `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`. It defines the channels, send operations, messages and payload schemas for those events.

## Key elements
All five events use `x-transport: outbox`. Each has a channel, a `send` operation, a message and a payload schema, all with `additionalProperties: false`.

| Channel (address) | Operation | Payload | Meaning |
|---|---|---|---|
| `domain.user.setup_requested` (`user.setup_requested`) | `domainUserSetupRequested` | `userId` | An admin created a user with no password and asked for a setup to be queued (see `userService.create`). `account` subscribes. |
| `domain.user.deactivated` (`user.deactivated`) | `domainUserDeactivated` | `userId` | An admin banned an account (`active: true` → `false`), committed with the save that ended its sessions. `account` purges the one-time links. |
| `domain.user.deletion_canceled` (`user.deletion_canceled`) | `domainUserDeletionCanceled` | `userId`, `canceledAt` (ISO string) | Staff restored an account that was scheduled for erasure. `account` drops the restore link and notifies the owner. |
| `domain.user.erased` (`user.erased`) | `domainUserErased` | `userId` | An account was hard-deleted, committed in the erasure transaction. `users` subscribes to its own event and asks the analytics provider to forget the id (GDPR Art. 17). |
| `domain.user.profile_changed` (`user.profile_changed`) | `domainUserProfileChanged` | `userId`, `changed[]` | A personal-data field was rectified. |

- `changed` is an array of the `UserChangedField` enum: `username`, `email`, `phone`, `website`, `imageUrl`.
- Message names follow the pattern `User<Event>DomainEvent`, with matching `...Payload` schemas under `components.schemas`.

## Relationships
- `src/modules/users/asyncapi.webhooks.yaml`: the `profile_changed` description says a webhook carries this event (GDPR Art. 19). The webhook is presumably defined in that sibling file.
- `src/modules/users/openapi.yaml`: the file doesn't reference it directly. It is the module's REST contract, and the admin actions described here (create, ban, restore) are presumably triggered through it.
- `src/modules/zammad/module.yaml`: the file doesn't mention it, so there is no visible interaction.
- Subscribers are described in prose: the `account` module for setup, deactivation and deletion cancellation, and `users` itself for erasure. In-process listeners in other modules may also act on `profile_changed`.

## Notes
- The file is a fragment, so `$ref`s such as `#/components/messages/...` resolve only after merging.
- `profile_changed` carries field names only, never values. The outbox row is kept and the delivery log is replayable, so values would persist.
- `canceledAt` is when the cancellation happened, not when the handler runs. The erasure ledger dates its row by it.
- Events are committed in the same transaction or save as the state change they describe.
