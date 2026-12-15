---
source: src/modules/account/emails.ts
source_sha256: 763948077fac32a7b7ff211e6e894b7b89b3fed5a99e4f18272512a159a2e90e
context_sha256: 31ad8ace284ea2bb7d41bd53d9d5c967fcbabbc20f38df75bb175838ef0e7025
generated_at: 2026-12-14T11:30:42.460154+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/emails.ts

## Purpose
Holds the copy for every email the account module sends, resolved into finished strings. Templates only interpolate and never translate. Emails render later in `src/infrastructure/adapters/email.worker.ts`, where no request or locale store exists, so each builder takes the recipient's `locale` explicitly. Each builder binds its own translator to that locale and returns a complete `EmailContent` (template name, subject and render data).

## Key elements
- `greetableName(user, address)`: returns `user.username` only when the user has `verifiedAt` set and `address` matches `user.email` after `normalizeEmail`. Otherwise it returns `''`. This keeps user-chosen display names out of mail sent to unverified addresses.
- `accountMail({...})` (internal): the shared frame for all account mails.
  - It takes a `template` (`account.<flow>`), `locale`, `name`, a `body(t)` callback and an optional `security` flag.
  - Copy keys are derived as `account.email.<flow>.*`. It sets `subject`, `pageMetaTitle` and `greeting`, spreads in the flow's body slots, and sets `footer`.
  - The footer names the support address (`supportEmail()`) when `security` is true. Otherwise it is the generic `email.footer`.
- `greetingFor` (internal): uses `account.email.greeting-anonymous` when the name is empty, and the template's own `...greeting` key otherwise.
- Builders, each returning `EmailContent`:
  - `verifyRequestEmail(locale, name, token, kind = 'verify')`: confirmation link. `kind` is `'verify'` or `'email-change'` and selects the frontend page.
  - `emailChangeNoticeEmail(locale, name, newEmail, undoToken)`: a security notice to the old address when a change is requested. It carries an `email-undo` link.
  - `resetRequestEmail(locale, name, token)`: password reset link.
  - `setupRequestEmail(locale, name, token)`: admin-created account setup. It uses the same link type as reset, plus Terms and privacy links.
  - `twoFactorCodeEmail(locale, name, code, minutes)`: login code with no link.
  - `reauthCodeEmail(locale, name, code, minutes)`: step-up code for accounts with no password, with no link.
  - `twoFactorChangedEmail(locale, name, change, method)`: security notice with no acting link.
  - `TwoFactorChange` type: `'enrolled' | 'removed' | 'disabled' | 'codes-regenerated'`.
  - `BackupCodeUse` type: `'sign-in' | 'recheck'`. It is used by `twoFactorBackupCodeUsedEmail`, which is declared after the visible part of the file.

## Relationships
- `src/infrastructure/adapters/config.ts`: supplies `supportEmail()` for security-mail footers.
- `src/infrastructure/adapters/mailer.ts`: supplies the `EmailContent` type that every builder returns.
- `src/infrastructure/i18n` (`index.ts`): supplies `translator(locale)` and `getDefaultLocale`. The `catalog.ts` and `context.ts` neighbors are not imported directly in the visible code.
- `src/infrastructure/persistence/normalize-email.ts`: `normalizeEmail` is used for the address comparison in `greetableName`.
- `src/modules/account/config.ts`: supplies the link builders `accountFrontendLink`, `accountExportLink` and `accountTermsLink`, and the `AccountLinkKind` type.
- `@modules/users`: `privacyFrontendLink` is used in the setup email.
- `@types`: `CallerContext` is imported.
- The account services (`email-change`, `password-reset-request`, `password-reset`, `account-deletion`, `export`, `export-job`, `oauth`) and `index.ts` are graph neighbors. They are presumably the callers of these builders, but the visible content shows no direct interaction. Comments name `password-reset-request.ts` (`requestAccountSetup`) as related. A comment on `verifyRequestEmail` also names a verification-token service, which is not among the graph neighbors listed.

## Notes
- Every `template` is passed as a literal, and the property is `readonly`. Comments say cross-cutting sweeps read `template:` lines as published names, and the name is shared with a twin repository.
- Code emails (`twoFactorCodeEmail` and `reauthCodeEmail`) deliberately include no `linkUrl`. A mail with both a code and a button would train recipients to click, which a phishing page could exploit.
- `minutes` is passed in so the copy and the server's expiry cannot disagree.
- `greetableName` is meant to be applied at the send site, so templates do not have to remember the verified-address rule.
- The email-change notice goes out when the change is requested, not when it completes. The undo link is valid for 7 days.
- Some imports (`getDefaultLocale`, `accountExportLink`, `CallerContext`) are not used in the visible portion. Later code may use them.
