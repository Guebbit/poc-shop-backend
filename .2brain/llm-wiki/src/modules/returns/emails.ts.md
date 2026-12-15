---
source: src/modules/returns/emails.ts
source_sha256: 7136576f6717c2ddb19d8e06c1ba37aadeaf51015a3e7be0b83f30aceae14c9d
context_sha256: 971bc824a27d5544a33ed0c2fbc1eb202ba84ffcb1852dad6103482ba3b3a064
generated_at: 2026-12-14T14:01:05.452742+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/emails.ts

## Purpose
Builds the finished, localized content of the emails the returns module sends: withdrawal acknowledgements, return requests, approvals, declines, closings, and replacement and repair notices. The language is passed in as an argument and the output is already-rendered text, so the mailer that renders it later resolves no translations. All notice kinds use one template, `returns.notice`. They differ only in copy, which lives in the locale files.

## Key elements
- `ReturnNoticeKind`: union of the nine notice kinds (`withdrawal-acknowledged`, `withdrawal-recorded`, `return-requested`, `return-opened`, `return-approved`, `return-declined`, `return-closed`, `return-replaced`, `return-repaired`). Each names a copy block in the locale files.
- `ReturnNoticeInput`: the data a notice needs:
  - `orderRef` and `at` are required.
  - `returnPostage`, `recorded` (`{ via, at }`), `declineReason`, `declineMessage`, `refund` (`{ amount, currency }`), `returnAddress` and `remedyChoice` are optional.
- `returnNoticeEmail(kind, locale, name, input)`: the only export besides the types. It returns `EmailContent` with:
  - `template: 'returns.notice'`.
  - A subject from `returns.email.<kind>.subject`.
  - A `data` object containing `locale`, `pageMetaTitle`, `greeting`, `body`, `postage`, `address`, `remedyNotice` and `footer`.
- `stamp` (private): formats a date with `Intl.DateTimeFormat` using the long date style, short time style, and the UTC time zone.
- `declineSentence` (private): returns the translated sentence for the decline code (`returns.email.decline-reason.<code>`). If staff wrote a message, it is appended as-is. It returns an empty string when there is no decline reason.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: supplies the `EmailContent` type that `returnNoticeEmail` returns. `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` is listed as a neighbor.
- `src/infrastructure/i18n/index.ts`: supplies `translator(locale)`, which produces every string. `src/infrastructure/i18n/context.ts` is also a graph neighbor, but this file does not reference it directly.
- `src/domain-primitives/money.ts`: `formatMoney` formats the refund amount for the locale.
- `src/modules/shop/index.ts`: `addressLine` formats the `ShopAddress` of the return address. `src/modules/shop/service.ts` is also a neighbor, but this file does not import it directly.
- `src/types/index.ts`: supplies `ReturnPostagePayer` and `ShopAddress`.
- `src/modules/returns/services/notify.ts` and `src/modules/returns/index.ts` are graph neighbors. Their use of this file is not visible here, but `returnNoticeEmail` is what they would call to build a notice.
- `src/modules/returns/tests/unit/emails.test.ts`: unit tests for this file.
- The header comment says the same rule applies in `@modules/account/emails`.

## Notes
- Dates are always printed with date and time in UTC. The code comments cite Art. 11a, which requires an acknowledgement on a durable medium, and say a bare local time is ambiguous.
- A postage line appears only when `returnPostage` is set and the kind is not `return-declined`, `return-closed`, `return-replaced` or `return-repaired`. Withdrawals before dispatch omit `returnPostage` so that no postage line appears.
- `declineMessage` is staff's own wording and is not translated. Only the reason code's sentence is in the buyer's language.
- `recorded`, `refund` and the decline fields fall back to empty strings in the translation parameters when absent. `postage`, `address` and `remedyNotice` become `undefined`.
- `via` resolves `returns.email.via-<via>`, so the value of `recorded.via` must match a key in the locale files.
