---
source: src/infrastructure/persistence/normalize-email.ts
source_sha256: 83e0f7ee7ab367730508836dd696e57eb0acd8d8267f6ad0591cbb7dab3a0d79
context_sha256: ca11899358c942b5602e9fbc67bf7bc50d30adc74b98d88ad5e653f7cdeedef8
generated_at: 2026-12-19T11:04:39.112545+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/normalize-email.ts

## Purpose
Defines the single normalisation applied to an email address before it is stored, looked up or compared: trim, then lowercase. It also provides a stricter "mailbox" canonicalisation for budgets only. The aim is that two casings of one address never count as two callers or two rows.

## Key elements
- `normalizeEmail(email)`: returns `email.trim().toLowerCase()`. This is the only way the app normalises an address.
- `canonicalMailbox(email)`: returns the `local@domain` mailbox an address delivers to, for budgets only.
  - It starts from `normalizeEmail`.
  - It drops the `+tag` from the local part. The tag is dropped only after a non-empty local part, so `+@x` is unchanged.
  - For `gmail.com` and `googlemail.com`, it also removes dots from the local part and rewrites the domain to `gmail.com`.
  - If there is no `@`, or `@` is the first character, it returns the normalised string as is.
- `DOT_INSENSITIVE_DOMAINS` (not exported): the set `gmail.com` and `googlemail.com`.

## Relationships
The neighbor list includes consumers in several layers: rate limiting (`rate-limit.ts`), the job store, account email, mail-budget, email-change and session services, orders, tasks contact, personal-data-subject and zammad handover. The file imports nothing itself. The code shown does not say which of these call `normalizeEmail` and which call `canonicalMailbox`.
- Its doc comment names three kinds of caller: a module's schema-level cast, an infrastructure budget keyed on a submitted address, and any other module's own email field.
- `tests/unit/infrastructure/persistence/normalize-email.test.ts` covers the functions directly.
- `tests/cross-cutting/normalize-email-conformance.test.ts` is a cross-cutting conformance test for the normalisation.

## Notes
- Use `canonicalMailbox` for budgets only, never for storage or uniqueness. Accounts may legitimately register `a@x` and `a+shop@x`, and rewriting a stored address would change who the account says it is.
- Budgets use the mailbox so that `a+1@x`, `a+2@x` and `A@x` count as one inbox. Minting a new tag therefore doesn't escape a budget.
- Dot removal and the `googlemail.com` rewrite apply only to the two Gmail domains. Other domains keep their dots and only lose the `+tag`.
- The tag is cut at the first `+`, and only when that `+` falls after position 0 and before the last `@`.
