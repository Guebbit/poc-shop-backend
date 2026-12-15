---
source: src/modules/users/asyncapi.webhooks.yaml
source_sha256: 3eac6909d6184794fda1dd2dc7dfbceef5140693ee966cd987134128e89d3e50
context_sha256: 810dadbf670d7440a6bc0f46157ee328893deb32dd5e840bfd7b724da0035cb8
generated_at: 2026-12-14T14:32:48.219473+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the users module's outgoing webhook events, `user.erased` and `user.updated`. It is not a standalone document. The bundler merges it into the `webhooks` section only while the webhooks module exists (`scripts/contracts/asyncapi-section-fragments.ts`). Each event uses the Standard Webhooks envelope `{ type, timestamp, data }` and carries ids only. A recipient already got the person's data through the API, so it holds the `userId` (GDPR Art. 19, `docs/understand/data-protection.md`).

## Key elements
- **Channels** `user.erased` and `user.updated`: both have `x-read-rule: read:User`, are served on `#/servers/subscriberEndpoint`, and each carries one message.
- **Operations** (both `action: send`):
  - `webhookUserErased`: fired once per erasure, in the erasure's own transaction. Triggers are an admin hard delete, the purge after the self-deletion grace, and the inactivity erase. It does not fire at the lock, at the start of the grace, or for a soft delete.
  - `webhookUserUpdated`: fired once per committed change to username, email, phone, website or picture. Sources are an admin edit, the owner's profile edit, an email-change confirmation and its undo. It does not fire for an unchanged resend, an unconfirmed email-change request, or preference changes (locale, consent).
- **Messages** `UserErasedEvent` and `UserUpdatedEvent`: each has `headers` set to `#/components/schemas/WebhookHeaders`, and its payload is the matching envelope.
- **Schemas**:
  - `UserIdPayload`: `{ userId }`, using the shared `Id` schema.
  - `UserErasedEnvelope`: `type` is `user.erased`, with a `date-time` `timestamp` and `data` of `UserIdPayload`.
  - `UserUpdatedPayload`: `userId` plus a non-empty `changed` array. Allowed values are `username`, `email`, `phone`, `website` and `imageUrl`.
  - `UserUpdatedEnvelope`: `type` is `user.updated`, with `timestamp` and `data` of `UserUpdatedPayload`.
  - All schemas set `additionalProperties: false`.

## Relationships
- `src/modules/webhooks/asyncapi.yaml`: declares what this file references but does not define, namely `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`. The `Id` schema is also referenced here and not defined in this file.
- `src/modules/users/asyncapi.domain-events.yaml`: the users module's other AsyncAPI file. This file never references it.

## Notes
- The payloads deliberately omit values. `user.erased` carries the id alone, so the delivery log never holds a fresh copy of an erased person's address. `user.updated` names the changed fields in `changed` but never their values, so the recipient refetches the account through the API.
- On `user.erased`, a recipient is expected to drop what it holds under that `userId`.
- Refs only resolve after bundling with the webhooks module present.
