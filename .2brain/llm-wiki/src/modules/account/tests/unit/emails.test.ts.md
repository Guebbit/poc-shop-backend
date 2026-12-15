---
source: src/modules/account/tests/unit/emails.test.ts
source_sha256: ef77a43e999cd381e32debab4619f9b3a1f542eaa0aa905a2deab7bd71431737
context_sha256: 7ae6cf7ef494935666732727e3fb526c14bfbff42b5a8e63cbe8dc0466e6b4e2
generated_at: 2026-12-14T11:58:17.945286+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/emails.test.ts

## Purpose
Unit tests for the account email builders in `@modules/account/emails`. The builders return plain data (`template`, `subject`, `data`), so a wrong template, a wrong link, a swapped token or an unresolved translation would not throw. These tests assert on the built content itself, including that interpolation and translation ran.

## Key elements
- **Fixtures**: `NAME` ("Ada Lovelace"), `TOKEN`, and `PURGE_AT` (2026-11-05T00:00:00Z).
- **Adapters**:
  - `scheduledWithDate` pins the due date on `deletionScheduledEmail`, so it has the same signature as the other link builders.
  - `restoredByStaff` calls `accountRestoredEmail` with the staff flag set to `true`.
- **`LINK_EMAILS`**: a table of `[name, builder, template, linkKind]` for the four link emails. The link kinds are `verify`, `reset`, `setup` and `restore`. The builders are `verifyRequestEmail`, `resetRequestEmail`, `setupRequestEmail` and `deletionScheduledEmail`.
- **`CONFIRM_EMAILS`**: a table of `[name, builder, template]` for the link-free emails. These are `resetConfirmEmail`, `accountDeletedEmail`, `accountRestoredEmail` and `exportFailedEmail`.
- **`copySlots`**: returns the `subject` and `data` string entries, leaving out `locale` and `linkUrl`.
- **Test groups**:
  - Templates: each builder names the expected template, and all templates are distinct.
  - Action links: `data.linkUrl` equals `accountFrontendLink(kind, { locale, token })`. Each flow gets a different URL. The setup mail carries the Terms and privacy URLs. The recipient's locale appears in the link path.
  - Copy: every slot is a non-empty string that does not look like a raw i18n key (`/^account\.email\./`). The name is interpolated. The locale reaches both `data.locale` and the translation. The footer is shared across emails, except the security notices that name support (matched on `process.env.NODE_SUPPORT_EMAIL`).
  - Scheduled deletion: the date, time and "UTC" are formatted in English and Italian, and a non-midnight time is printed.
  - Export-ready email: template `account.export-ready`, `linkUrl` from `accountExportLink`, the expiry days appear in the text, and the greeting is "Hello!" when the name is empty.
  - Two-factor locked email: template `account.two-factor-locked`, with real copy in `en` and `it` that names the minutes.
- The file imports several other builders (`passwordChangedEmail`, `twoFactorCodeEmail`, `signInMethodChangedEmail` and others). They are not used in the visible part of the file, and the rest of it was not shown.

## Relationships
- `src/modules/account/emails.ts`: the code under test. It supplies all the builders and `greetableName`.
- `src/modules/account/config.ts`: supplies `accountFrontendLink`, `accountExportLink` and `accountTermsLink`. The tests use them to compute the expected URLs.
- `src/modules/users/index.ts`: supplies `privacyFrontendLink`, which is compared against the setup email's `privacyUrl`.
- `tests/support/environment.ts`: supplies `setEnvironment`, imported through the `@tests/environment` alias.
- `src/modules/users/config.ts`: not referenced directly in the visible code.

## Notes
- The tests compare against the real link helpers instead of hard-coded URLs. The helpers have their own suites (`config.test.ts` and `frontend-link.test.ts`).
- `setupRequestEmail` has its own `setup` link kind. It spends the same `password`-type token as the reset flow, but from the page that asks the user to accept the Terms.
- A failed translation lookup would show up as the raw key in the inbox (for example `account.email.verify-request.intro`). The tests guard against this by rejecting values that start with `account.email.`.
- The footer test reads `process.env.NODE_SUPPORT_EMAIL` to tell the support-naming notices apart from the shared footer.
