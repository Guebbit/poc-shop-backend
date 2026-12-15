---
source: src/modules/api-keys/services/api-keys.ts
source_sha256: 38a22153fa73584486c9f4553933c8ce82a5be75a45b2909b59d4fe675f8ef2d
context_sha256: 826c453c7ec7b9c543cdca238e3c2eb0b0881c45d195071380a431a12e97a155
generated_at: 2026-12-14T12:09:54.083773+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/services/api-keys.ts

## Purpose
Service layer for machine-to-machine API credentials: listing, fetching, minting and (per the module doc) revoking them. Everything is tenant-scoped through `context.caller.tenantId`. Minting validates the requested permission subset and the expiry, audits the action, and emails the minter.

## Key elements
- **`isMintable(id, caller)`** (private): a rule may go on a credential only if it is declared, `tenant`-scoped, has no `stepUp`, is not `credential: false`, and is currently held by the minter (checked via `heldRules(caller)`).
- **`latestExpiry(now?)`**: the latest allowed expiry, one calendar year after `now`. `now` is injectable for tests.
- **`notifyMinted(minterId, apiKey)`** (private): fire-and-forget email to the minter. It looks the user up fresh, formats the expiry with `Intl.DateTimeFormat` in the minter's locale with UTC named, and calls `enqueueEmail`. Failures are only logged as warnings.
- **`findOwnApiKeys(userId)`**: every key the user minted, newest first, for the account data export. It returns metadata only (no secret) and reads all pages through `readAll`.
- **`apiKeysDeleteByUserId(userId, session)`**: the hard-account-deletion hook. It deletes the user's keys inside the caller's `ClientSession`.
- **`withStatus(rows, context)`** (private): adds `status` and per-row `actions` to stored rows. It does one `findAuthenticatableById` lookup per distinct minter, because a minter who can no longer sign in suspends their keys.
- **`list(context, filters)`**: a paginated, tenant-filtered search that returns `items`, `meta` and `maxExpiresAt`.
- **`get(id, context)`**: returns one key with its status. A missing key and another tenant's key both give the same 404 (`generic.error-item-gone`).
- **`mint(body, context)`**: returns 422 field errors when:
  - `expiresAt` is in the past (`api-keys.expiry-past`);
  - `expiresAt` is more than a year ahead (`api-keys.expiry-too-far`);
  - any requested permission is not mintable (`api-keys.permission-not-mintable`).
  
  The 422 for permissions carries the offending keys in a `permissions` field. Otherwise it generates the credential with `mintApiKey()`, stores it via `apiKeyRepository.create`, calls `notifyMinted`, and calls `recordAudit` with `ADMIN_API_KEY_MINTED`. The rest of the function is not shown here.

## Relationships
- **`../credentials`**: `mintApiKey` produces the plaintext, `publicPrefix` and `hash`. `displayIdOf` renders the prefix for the email.
- **`../audit`**: `apiKeysAuditActions` supplies the action names, and `recordAudit` (from `infrastructure/observability/audit`) writes the entries.
- **`../emails`**: `apiKeyMintedEmail` builds the mint email. `apiKeysRevokedEmail` and `KeysRevokedReason` are imported for the revoke flow.
- **`../model`**: the `ApiKeyDocument` type for stored documents. The module doc points to `model.ts#applyApiKeyTransform`, which omits `hash` from the wire shape.
- **`infrastructure/adapters/mailer`**: `enqueueEmail` sends the email. **`adapters/logger`** logs failures.
- **`infrastructure/http/response`**: `generateSuccess`, `generateReject` and `fieldError` build the responses.
- **`infrastructure/i18n`** (`t`, `getDefaultLocale`): translated error messages and the default locale for the minter's email.
- **`infrastructure/persistence/search`**: `readAll` and `MAX_CONFIGURED_PAGE_SIZE` page through the export.
- **`kernel/ability`** (`heldRules`) and **`kernel/permissions`** (`findRule`, `systemCallerContext`): the permission checks behind `isMintable`.
- Also imported but not in the neighbor list: `../repository`, `../presenter`, `./actions`, `@modules/users` (`userService`) and `@api/error-codes`.

## Notes
- Mint-time subset checking is not the only check. The code comment says permissions are re-checked on every request the key makes, in `src/modules/api-keys/services/resolver.ts`. A minter who is demoted later therefore cannot leave behind a key that reaches further than they can.
- `createdByUserId` uses `context.caller.id!`. This is safe because the route is behind `getAuth, isAuth`.
- Suspended status is derived from whether the minter can still sign in. It is not stored on the key.
- Mint-notification failures never fail the mint.
