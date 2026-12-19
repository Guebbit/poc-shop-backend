---
source: src/modules/account/asyncapi.domain-events.yaml
source_sha256: c089077d86fa6c6a7cc636be7cb6aa920ba904a5733147e7266cb08271bb7195
context_sha256: a3d133b03602dba498f96d0cc88ffbadacfe9c596b3037ee1963c0032bc0cb24
generated_at: 2026-12-19T11:11:58.664351+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the `account` module emits. Per its header comment, it is merged into the `domain-events` section (`shared/contracts/asyncapi.domain-events.yaml`), is backend-only, and is a fragment rather than a standalone document.

## Key elements
Each event has a channel, a `send` operation, a message, and a payload schema. All channels use `x-transport: outbox`.

- **`domain.account.sessions_revoked`** (`AccountSessionsRevokedDomainEvent`): the owner may be compromised. Triggers are logout everywhere, password-reset recovery, or an email change reported as not theirs. `api-keys` subscribes and revokes what the person minted. Payload: `userId`, `reason` (enum `password-reset`, `logout-all`, `email-change-undo`).
- **`domain.account.authenticator_removed`** (`AccountAuthenticatorRemovedDomainEvent`): a staff member's last authenticator app was removed. Their role grants nothing from then on, and `api-keys` revokes what they minted. It is not a session revocation. Payload: `userId`.
- **`domain.account.analytics_consent_withdrawn`** (`AccountAnalyticsConsentWithdrawnDomainEvent`): analytics consent was withdrawn, or refused the first time (any answer but `false` → `false`). It is committed with the profile save. `account` subscribes to its own event and asks the analytics provider to forget the id (GDPR Art. 7(3), 17). Payload: `userId`.
- **`domain.account.export_failed`** (`AccountExportFailedDomainEvent`): a data export could not be built. It is committed when the row moves to `failed`, and a subscriber may open work from it. Payload: `userId`, `exportId`.
- **`domain.account.export_ready`** (`AccountExportReadyDomainEvent`): an export is ready, committed when the row moves to `ready`. A later ready export closes the work an earlier failure opened. Payload: `userId`, `exportId`.
- **Operations**: `domainAccountSessionsRevoked`, `domainAccountAuthenticatorRemoved`, `domainAccountAnalyticsConsentWithdrawn`, `domainAccountExportFailed` and `domainAccountExportReady`. All have `action: send`.

All payload schemas are objects with `additionalProperties: false`.

## Relationships
- `src/modules/account/module.ts`: the account module that owns these events. The file itself doesn't show how the module uses it.
- `shared/rules/outbox.yaml`: related to the `x-transport: outbox` declared on every channel. The file doesn't show what the rules contain.
- The content names `api-keys` as a subscriber of the sessions-revoked and authenticator-removed events. `account` itself subscribes to the consent-withdrawn event.

## Notes
- Some operation `summary` values are cut short. `domainAccountExportFailed` ends at "(GDPR Art.", which looks like truncation at the first period. The full text is in the channel `description`.
- Long `$ref` strings for the authenticator-removed and consent-withdrawn operations are split across lines with `\` escapes inside double-quoted YAML strings.
- Event ids are `domain.account.<snake_case>`, and the channel `address` drops the `domain.` prefix.
- The consent-withdrawn channel description has an irregular line break in the middle of a sentence.
