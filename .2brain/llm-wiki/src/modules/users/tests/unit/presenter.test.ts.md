---
source: src/modules/users/tests/unit/presenter.test.ts
source_sha256: b89f49f900f428b3452d57aa1bf63cce973fab084877b99750cee49fb8dece80
context_sha256: b44700abbac18be3623e08056c657c0a70608a63390a499ded0ee26e220a583e
generated_at: 2026-12-14T14:48:22.758578+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/presenter.test.ts

## Purpose
Unit tests for how `presentAccount` handles a user's stored, encrypted phone number. They pin down that an undecryptable phone is dropped from the account view, logged without its value, and counted in a metric, so one bad phone does not break every account page.

## Key elements
- `ID` — the hex id (`507f1f77bcf86cd799439011`) used for every test account. It is the id the phone's encryption is bound to.
- `accountWith(phone)` — builds an unsaved `userModel` document (email `ada@example.com`, username `ada`) with the given stored phone, or none.
- `unreadableCount()` — reads the first value of `usersPhoneUnreadableTotal` and returns 0 if there is none. Tests compare it before and after.
- Test cases in `describe('presentAccount, the phone')`:
  - **Readable phone** — a phone encrypted with `encryptPii(..., phoneAad(ID))` appears in plain text as `+39 333 1234567`.
  - **Unreadable phone** — a phone sealed with `phoneAad('another')` (the wrong account binding):
    - `phone` is absent from the result, while other fields such as `email` are still present.
    - The counter goes up by exactly 1.
    - `logger.warn` is called with an object containing `userId: ID`.
    - The stored ciphertext never appears in the serialized warn calls.
  - **No phone** — `phone` is absent and the counter does not change.

## Relationships
- `presenter.ts` — supplies `presentAccount`, the function under test. It is called with the document and `null` as its second argument.
- `model.ts` — supplies `userModel`, the `UserDocument` type, and `phoneAad`, which derives the binding that ties a ciphertext to an account id.
- `pii-encryption.ts` — supplies `encryptPii`, used to build stored phone values in the test.
- `metrics.ts` — supplies `usersPhoneUnreadableTotal`, the counter whose value is read.
- `logger.ts` — supplies `logger`. The test spies on its `warn` method and silences it with `mockReturnValue(undefined)`.

## Notes
- The "unreadable" case uses a valid ciphertext bound to a different account id, not corrupted data. It therefore relies on the binding check failing the decryption.
- The counter is process-global and is never reset. Tests compare before and after values instead of asserting absolute counts.
- `warn.mockRestore()` runs at the end of the unreadable test, not in a teardown hook. If an earlier assertion fails, the spy stays in place.
