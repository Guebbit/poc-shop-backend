---
source: src/modules/users/presenter.ts
source_sha256: 81066770642bd5a35232123b7c0875ba48cf4312fc42fd4954dd2c585641475e
context_sha256: d8e7f3dd3922cec85b81653e21c6538217f61f703c27be09e700bbd30bd413da
generated_at: 2026-12-14T14:37:01.617093+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/presenter.ts

## Purpose
The single place where a stored account (`UserWire`) is shaped into the `Account`, `User`, or `UserListItem` API contract. It is pure mapping: lookups and the rules behind `actions` live in `./services`. Controllers outside the module reach it through the service layer rather than importing `./model`, to respect the persistence wall.

## Key elements
- `readablePhone(document)` – decrypts the stored phone with `decryptPii` using `phoneAad(document.id)`. It returns `undefined` if the phone is absent or cannot be decrypted. On failure it increments `usersPhoneUnreadableTotal`, records the error on the active span, and logs a warning containing the account id only.
- `optionalPhone` (private) – returns `{ phone }` or `{}` so the key is omitted when the phone is unreadable.
- `sharedFields(document, role)` (private) – builds the fields common to `Account` and `User`. Optional fields are only included when defined, dates are ISO-stringified, and `role` is omitted when `null`. This is the only place `phone` reaches the wire.
- `presentAccount(document, role)` – an account as its own holder sees it (`/account`, the signup answer), with no `actions`. Wrapped in `carryVersion`.
- `presentUser(document, role, actions)` – the staff view for `/users` reads and writes. It adds the caller-assembled `actions` and `purgeAt` to the shared fields, wrapped in `carryVersion`.
- `presentUserListItem(document, role, actions)` – a slim row for the staff list. It has no phone, website or pending email, and it does not use `carryVersion`.

## Relationships
- **`src/modules/users/model.ts`** – supplies the `UserWire` type and `phoneAad`, the additional authenticated data used for phone decryption.
- **`src/infrastructure/security/pii-encryption.ts`** – `decryptPii` does the phone decryption.
- **`src/infrastructure/persistence/versioning.ts`** – `carryVersion` copies version information from the document onto the presented `Account` or `User`.
- **`src/infrastructure/adapters/logger.ts`** and **`src/infrastructure/observability/tracer.ts`** – the logger and `recordErrorOnActiveSpan` are used on the unreadable-phone path.
- **`src/modules/users/metrics.ts`** – provides the `usersPhoneUnreadableTotal` counter, which backs the `UserPhoneUnreadable` metric.
- **`src/types/index.ts`** – provides the `Account`, `User`, `UserActions` and `UserListItem` contracts.
- **`src/modules/users/services/export-profile.ts`** – the strict counterpart. The data export fails when `readablePhone` leaves out a stored phone.
- **`src/modules/users/services/update.ts`** – stores the phone encrypted under `NODE_PII_ENCRYPTION_KEY`.
- **`src/modules/users/services/read.ts`** and **`src/modules/users/services/index.ts`** – the services sit alongside the presenter. The `actions` rules live in `./services`, and callers pass the finished block in.
- **`src/modules/users/friends/account.ts`** – `account`'s controllers get the presenter's shaping through the users service layer instead of importing `./model`.
- **`src/modules/users/tests/unit/presenter.test.ts`** and **`src/modules/users/tests/integration/service.test.ts`** – the unit test covers the presenter, and the integration test exercises it alongside the services.

## Notes
- Decryption failures are deliberately quiet. One unreadable phone (a dropped key, or a value copied to another row) must not cause a 500 on every account page.
- `role` must be the caller's current tenant role, read from the membership store. The document holds no role of its own.
- `sharedFields` takes `UserWire` rather than a hydrated document. Hydrated documents satisfy it too, and `search()` rows carry no credential material.
- The list item shows the hold only as a flag, and it decrypts nothing personal. The detailed hold information comes from the audited detail read.
