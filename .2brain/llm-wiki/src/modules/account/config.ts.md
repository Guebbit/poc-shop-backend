---
source: src/modules/account/config.ts
source_sha256: 19e7d08aa1b527269e6a126dca98c72eea08bf9da943c218cdb931e8265e796f
context_sha256: 9de7e568ee9d057073bb03bb4aa1d557708d63429996e5489f1c18595bca647b
generated_at: 2026-12-14T11:27:05.193340+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/config.ts

## Purpose
Holds the `account` module's own configuration: the frontend link templates for the token-bearing confirmation emails, token and retention lifetimes, the data-export store path, and the breached-password switches. It exists because `src/infrastructure/http/frontend-link.ts` only turns a resolved template into a URL and may not know about `account` or its link kinds. The kinds, and their env vars and defaults, are therefore declared here.

## Key elements
- `AccountLinkKind` – union of the six token-bearing kinds: `verify`, `reset`, `setup`, `restore`, `email-change`, `email-undo`.
- `accountConfig` – `defineConfig` for `account`. It covers:
  - eight `NODE_FRONTEND_LINK_*` templates (VERIFY, RESET, SETUP, RESTORE, EMAIL_CHANGE, EMAIL_UNDO, EXPORT, TERMS), each defaulting to a row read from the shared links file;
  - `NODE_PASSWORD_RESET_TTL_MS` (default 1 hour) and `NODE_EMAIL_VERIFY_TTL_MS` (default 1 day);
  - `NODE_INACTIVE_ACCOUNT_DAYS` (default 0) and `NODE_INACTIVE_MINIMISE_DAYS` (default 1095);
  - `NODE_ACCOUNT_EXPORT_TTL_DAYS` (default 7);
  - `NODE_ACCOUNT_DELETION_GRACE_DAYS` (default 30, range 1–31);
  - `NODE_ERASURE_LEDGER_RETENTION_DAYS` (default 220);
  - `NODE_TERMS_VERSION` (default `'1'`).
- `exportStoreConfig` – `NODE_ACCOUNT_EXPORT_STORE_PATH`, default `tmp/storage/exports`.
- `breachedPasswordsConfig` – `NODE_PASSWORD_BREACH_LIST` (default on), `NODE_PASSWORD_BREACH_HIBP` (default off) and `NODE_PASSWORD_BREACH_HIBP_TIMEOUT_MS` (default 1500).
- `accountFrontendLink(kind, { locale, token })` – builds a frontend URL for one of the six kinds. It looks up the env var through `LINK_ENV_VAR` and passes the token to `frontendLink`.
- `accountExportLink(locale)` – the link in the "export is ready" mail. It carries no token.
- `accountTermsLink(locale)` – link to the Terms page, used in the setup mail.
- `deletionPurgeAt(requestedAt)` – the earlier of `requestedAt + grace days` and one calendar month later at 00:00 UTC.
- `exportRetentionMs()` – export keep time in milliseconds.
- `erasureLedgerRetentionMs()` – ledger row keep time in milliseconds.

## Relationships
- `src/infrastructure/config/define.ts` and `src/infrastructure/config/fields.ts` supply `defineConfig` and the `flag`, `int` and `text` field builders.
- `src/infrastructure/http/frontend-link.ts` supplies `frontendLink`, `linkTemplate` and `ownLinkRows`. `ownLinkRows('links', …)` reads the account's rows from the shared links file, and `src/infrastructure/config/shared-rules/frontend-links.ts` is the related config rule for that file.
- `src/domain-primitives/time.ts` supplies `DAY_MS`, `HOUR_MS` and `oneCalendarMonthLaterUtc`.
- The neighbouring account files (`emails.ts`, `jobs.ts`, `module.ts`, `consent-record.ts`, and the `services/` files for account deletion, breached passwords, erasure ledger and export job, rows and store) are graph neighbors of this file. From this file alone, only the exported config objects and helpers are visible as the interface they would use. The file does not show which one imports what.

## Notes
- A missing or misspelt row in the shared links file stops the boot (`ownLinkRows`).
- The token travels in the URL fragment (`#token=`), so it never reaches server logs, proxy logs or `Referer` headers. `{token}` is filled in by `frontendLink`, not parsed by the frontend.
- `deletionPurgeAt` applies both bounds because 30–31 days can overrun one calendar month when February is in the window. GDPR Art. 12(3) asks for erasure within one month. The 31-day maximum is a ceiling in code, not in the contract.
- `NODE_ERASURE_LEDGER_RETENTION_DAYS` must outlast the oldest backup. The 220-day default is the backup keep (6 monthly snapshots, up to about 7 months) plus a margin.
- The retention helpers read config at call time, so changes apply to the next export built and the next reaper run.
- Seven link kinds in the shared file's `LINKS` map are not all in `AccountLinkKind`. `export` and `terms` have their own helpers.
