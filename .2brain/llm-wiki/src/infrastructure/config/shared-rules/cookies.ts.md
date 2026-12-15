---
source: src/infrastructure/config/shared-rules/cookies.ts
source_sha256: 399703fb8ea7418bc7fbeb726a2edbd44b253bad561864dbdfd704888630293c
context_sha256: 23cbdc84fd48b78b8949c052fd9402b4b5fc390a9389de5ac217eafc7b299f40
generated_at: 2026-12-14T10:54:11.763384+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/cookies.ts

## Purpose
Defines the Zod schemas for the cookie inventory: every cookie (or, in the frontend's own file, browser storage item) an app sets. One row format is used for both the per-module fragment files and the joined `shared/rules/cookies.generated.yaml`. It uses relative imports only (see `load.ts`).

## Key elements
- `cookieRowSchema` (internal, strict): one cookie or storage item, with these fields:
  - `name`: the wire name, non-empty.
  - `setter`: `backend`, `frontend` or `library`.
  - `kind`: `cookie`, `localStorage` or `sessionStorage`.
  - `purpose`: a one-sentence description, which the GDPR table prints.
  - `necessity`: `necessary` (the ePrivacy Art. 5(3) exemption) or `preference`.
  - `secret`: a boolean; when true, the log scrubber never writes the value.
  - `maxAgeMs`: optional positive integer lifetime in ms.
  - `lifetime`: optional, `sessionTier` or `challenge`, for lifetimes that are not constants.
- `rowId` (internal): a camelCase key regex, `^[a-z][A-Za-z0-9]*$`. The frontend uses it as a translation key.
- `cookiesFragmentSchema` (exported): the shape of a module's own `cookies.yaml`, which is `{ cookies: record<rowId, row> }`. It has no whole-inventory checks.
- `cookiesSchema` (exported): the shape of the joined `cookies.generated.yaml`. It uses the same record plus three refinements:
  - The inventory must not be empty.
  - No row may have both `maxAgeMs` and `lifetime`.
  - No `name` may appear twice.

## Relationships
- `scripts/contracts/fragments.ts` and the `npm run regenerate` step join the fragments into the generated file. The `cookiesFragmentSchema` doc comment names this flow.
- `registry.ts` is a sibling in `shared-rules` and sits next to this schema.
- `cookies-schema.test.ts` and `cookies-bundle.test.ts` are the tests for the schema and the joined bundle.

## Notes
- All objects are `strictObject`, so an extra key is rejected as a typo or as behaviour that belongs in code.
- The duplicate-name check lives only in `cookiesSchema` and not in the fragment schema, because a name can clash across two fragments only once they are joined.
- The `message` option on `refine` is deprecated in zod 4 but is still used here. ESLint disable comments mark each use, and moving every refine to `error` is a separate sweep.
