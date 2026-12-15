---
source: scripts/contracts/permission-security.ts
source_sha256: c1b28f9119365490623b5069dc2d6c56132fad96007793893d948208fdd59c1a
context_sha256: b9a882ca0359f3d7cff3f344a00e88634b6e661c8b44c75518677e3c62b765a9
generated_at: 2026-12-14T10:19:11.605085+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/permission-security.ts

## Purpose
A bundler step that reads the permission names an OpenAPI operation declares in its `security` requirements (the scopes list of `bearerAuth` / `apiKeyAuth`, e.g. `display:Payment`) and writes the error codes those permissions imply into the operation's `x-error-codes`. Fragments therefore never list these codes by hand. Rules are read through the kernel, not copied, so the contract follows the guard's own behaviour.

## Key elements
- `permissionNamesOf(operation)` — returns the de-duplicated permission names from an operation's security requirements, in first-seen order. It returns an empty array when the operation asks for none.
- `withPermissionErrorCodes` (a `Step`) — loops over every operation in the document and merges the codes from each named permission into `x-error-codes`. Codes within each status are de-duplicated and sorted. It only sets `x-error-codes` if the merged result is non-empty.
- `codesOfPermission(name, where)` (internal) — builds the per-status codes for one permission:
  - 403: the rule's `deniedCode`, or `FORBIDDEN` by default.
  - 403: `SECOND_FACTOR_ENROLLMENT_REQUIRED`, when `sendsEnrollment` is true.
  - 401: `REAUTH_REQUIRED`, when the rule has a `stepUp` tier.
  - Throws `[openapi] <METHOD> <route>: security names "<name>", which no rule declares.` for an unknown permission.
- `sendsEnrollment(name)` (internal) — true if some preset role, with `verified` either true or false, is withheld as staff (`staffRoleWithheld`). It must also hold the rule once `authenticatorArmed` is true and not hold it now. It builds a neutral `AuthContext` and checks with `holds`. This mirrors the kernel's `wouldHoldOnceEnrolled`.
- Constants: `PERMISSION_SCHEMES`, `ENROLLMENT`, `FORBIDDEN`, `REAUTH`.

## Relationships
- `./openapi-document` — supplies the `Operation` and `Step` types and `operationsOf`, which iterates route, method and operation.
- `@kernel/permissions` — supplies `PRESET_ROLES`, `findRule`, `staffRoleWithheld`, `callerForSubject` and the `PermissionSubject` type.
- `@kernel/ability` — supplies `holds`, the permission check.
- `@types` (`src/types`) — supplies the `AuthContext` type used to build the synthetic caller.
- `openapi-bundle.ts` is a graph neighbor, and the module docs say "the bundler" runs this step. The file itself does not import it, so the wiring lives on the bundler side.

## Notes
- Ordering matters: the step runs before the unknown-code check, so the codes it writes are validated too.
- Only the `bearerAuth` and `apiKeyAuth` schemes are read for permission names.
- The `AuthContext` built in `sendsEnrollment` is a placeholder. Only `id`, `roles` and the armed flag affect the result.
- `holds` is called with `<PermissionSubject>` widened, because the generic cannot correlate the rule's action and subject at runtime.
- Further design notes are in `scripts/contracts/fragments.ts` (the module doc's `@see` points at a section titled "the permission on an operation").
