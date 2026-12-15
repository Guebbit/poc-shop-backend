---
source: src/modules/account/asyncapi.domain-events.yaml
source_sha256: c089077d86fa6c6a7cc636be7cb6aa920ba904a5733147e7266cb08271bb7195
context_sha256: f2d9702680669be13175c07f5ab3ff9d994549305f71f1bf8e2e01ea001d7037
generated_at: 2026-12-14T11:26:10.306264+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the `account` module emits. Per its header comment, it is merged into the `domain-events` section (`shared/contracts/asyncapi.domain-events.yaml`), is backend-only, and is a fragment rather than a standalone document.

## Key elements
Five channels, each with a matching `send` operation, message, and payload schema. All use `x-transport: outbox`.

- `domain.account.sessions_revoked` (op `domainAccountSessionsRevoked`): the owner may be compromised. This covers logout everywhere, password-reset recovery, and an email change reported as not theirs. `api-keys` subscribes and revokes what the person minted. Payload: `userId`, `reason` (enum `password-reset` | `logout-all` | `email-change-undo`, titled `SessionsRevokedReason`).
- `domain.account.authenticator_removed` (op `domainAccountAuthenticatorRemoved`): a staff member's last authenticator app was removed. Their role grants nothing from then on, and `api-keys` revokes what they minted. It is not a compromise, so it is not a session revocation. Payload: `userId`.
- `domain.account.analytics_consent_withdrawn` (op `domainAccountAnalyticsConsentWithdrawn`): analytics consent was withdrawn or refused the first time, committed with the profile save. `account` subscribes to its own event and asks the analytics provider to forget the id (GDPR Art. 7(3), 17). Payload: `userId`.
- `domain.account.export_failed` (op `domainAccountExportFailed`): a data export could not be built, committed with the row's move to `failed`. A subscriber may open work from it. Payload: `userId`, `exportId`.
- `domain.account.export_ready` (op `domainAccountExportReady`): a data export is ready, committed with the row's move to `ready`. A later ready export closes the work an earlier failure opened. Payload: `userId`, `exportId`.

Each channel's `address` is its name without the `domain.` prefix (e.g. `account.export_ready`). Messages are named `Account<Event>DomainEvent`, and their payload schemas are `…Payload`. All payloads are objects with `additionalProperties: false` and string ids.

## Relationships
- `shared/rules/outbox.yaml`: every channel sets `x-transport: outbox`, so these events go through the outbox mechanism that file's rules cover. The fragment doesn't say what those rules contain.
- `api-keys` is the subscriber for the session and authenticator events. `account` subscribes to its own consent-withdrawn event.

## Notes
- The header comment names `shared/contracts/asyncapi.domain-events.yaml` as the merge target. The `$ref`s inside `operations` and `components` resolve only after the merge, because this file is not a complete document.
- Some operation `summary` values are truncated or shortened relative to the channel descriptions. `domainAccountExportFailed` ends at "(GDPR Art." and the consent summary is a single line.
- Long `$ref` strings in the authenticator-removed and consent-withdrawn operations are wrapped with `\` line continuations inside double-quoted YAML. Keep the continuation intact when editing.
