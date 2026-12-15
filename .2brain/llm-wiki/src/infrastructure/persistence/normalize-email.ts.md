---
source: src/infrastructure/persistence/normalize-email.ts
source_sha256: 83e0f7ee7ab367730508836dd696e57eb0acd8d8267f6ad0591cbb7dab3a0d79
context_sha256: ca11899358c942b5602e9fbc67bf7bc50d30adc74b98d88ad5e653f7cdeedef8
generated_at: 2026-12-14T11:12:34.108990+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/normalize-email.ts

## Purpose
Defines the single normalisation applied to email addresses before they are stored, looked up or compared: trim, then lowercase. It is shared so that different casings of one address never look like two callers or two rows, whether the address is cast in a module schema, used as a key for an infrastructure budget, or used in a login lookup. It also provides a stricter "mailbox" canonicalisation meant only for budgets.

## Key elements
- `normalizeEmail(email)`: returns `email.trim().toLowerCase()`. This is the normalisation used for storage, lookup and comparison.
- `canonicalMailbox(email)`: returns the mailbox an address delivers to, as `local@domain`. It starts from `normalizeEmail`, then:
  - drops a `+tag` from the local part, but only when the tag follows a non-empty local part (`+@x` is left unchanged);
  - for `gmail.com` and `googlemail.com`, removes dots from the local part and rewrites the domain to `gmail.com`.
  
  If there is no `@`, or the `@` is at index 0, it returns the normalised string unchanged.
- `DOT_INSENSITIVE_DOMAINS` (private): the set `gmail.com`, `googlemail.com`.

## Relationships
The graph lists many consumers, including rate limiting, the job store, the account email, mail-budget, email-change, device-cookie and login-observability modules, orders, contact tasks, personal-data-subject, and Zammad handover. Two test files cover the file: a unit test and a cross-cutting conformance test. The file imports nothing. The source shows only its exports, so how each neighbour uses them is not visible here. The module doc says the helpers serve three purposes:
- schema-level casts in modules;
- infrastructure budgets keyed on a submitted address;
- login lookups.

## Notes
- `canonicalMailbox` is for budgets only. Never use it for storage or uniqueness. Accounts may legitimately register `a@x` and `a+shop@x`, and rewriting a stored address would change the identity the account declares.
- Because the budget key ignores tags and Gmail dots, minting a new `+tag` does not get around a per-mailbox budget.
- Only the first `+` is used to find the tag. It must come after position 0 and before the last `@`.
- Dot removal and the `gmail.com` rewrite apply only to the Gmail domains. Other domains keep their dots.
