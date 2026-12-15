---
source: src/infrastructure/persistence/normalize-email.ts
source_sha256: 83e0f7ee7ab367730508836dd696e57eb0acd8d8267f6ad0591cbb7dab3a0d79
context_sha256: f4f4c2c9feadbda0f998214972ca6941c8efaa2e048306aa9a11a64426391b3a
generated_at: 2026-12-15T06:05:56.547789+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/normalize-email.ts

## Purpose
Defines the single email normalisation used across the app (trim, then lowercase), so two casings of one address never look like two callers or two rows. It also provides a stricter "mailbox" canonicalisation used only for budgets and rate limits.

## Key elements
- `normalizeEmail(email)`: returns `email.trim().toLowerCase()`. This is the normalisation for storing, looking up and comparing emails.
- `canonicalMailbox(email)`: returns the mailbox an address delivers to, as `local@domain`. It starts from `normalizeEmail`, then:
  - drops the `+tag` from the local part;
  - for `gmail.com` and `googlemail.com`, removes dots from the local part and rewrites the domain to `gmail.com`.
- `DOT_INSENSITIVE_DOMAINS` (private): the set `gmail.com` and `googlemail.com`.

## Relationships
The neighbor list gives no import direction, so the roles below are inferred from the file's own docs and the neighbors' names. I haven't confirmed them against the neighbors' code.
- Its doc comment names these use cases: module schema-level casts, infrastructure budgets keyed on a submitted address, and other modules' email fields. The likely consumers are the neighbors in `src/infrastructure/http/middlewares/rate-limit.ts`, `src/infrastructure/persistence/job-store.ts`, and the `src/modules/account/*`, `tasks`, `users` and `zammad` files.
- `tests/unit/infrastructure/persistence/normalize-email.test.ts` covers the functions directly.
- `tests/cross-cutting/normalize-email-conformance.test.ts` is a cross-cutting conformance test for the same behavior.

## Notes
- Use `canonicalMailbox` only for budgets, never for storage or uniqueness. Distinct accounts may legitimately register `a@x` and `a+shop@x`, and rewriting a stored address would change who the account says it is.
- The point of `canonicalMailbox` is that `a+1@x`, `a+2@x` and `A@x` count as one inbox, so a budget can't be bypassed by minting new tags.
- A tag is dropped only when the `+` comes after a non-empty local part and before the `@`. `+@x` is left unchanged.
- An input with no `@`, or with `@` at position 0, is returned as just the normalised string.
- Dot removal and the `googlemail.com` to `gmail.com` rewrite apply only to the two listed domains. Other domains keep their dots and their own domain.
