---
source: src/modules/account/session/idle.ts
source_sha256: 39aa40d14b8b5096bf909e23cc7591cdbb8d8c98460fcb86a87d8b8ab6798f23
context_sha256: 6819aa9ce960e530bcceadaf7c7909ad5a41874d631d2140049c76862f1b62f4
generated_at: 2026-12-14T11:43:29.007311+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/session/idle.ts

## Purpose
Backend enforcement of the staff idle timeout and staff lifetime cap. A session whose holder hasn't made a real request for too long ends, but only for staff and admins. Customer sessions are never idled out. It is enforced server-side because a client timer is only a courtesy. See `docs/understand/sessions.md#the-staff-idle-timeout`.

## Key elements
- `isStaff` (internal): true when `roles.tenant` or `roles.platform` is non-null.
- `idleLimitMilliseconds(roles)`: the idle limit in ms (`getStaffIdleTimeSeconds() * 1000`) for staff. It returns `0` for non-staff or when the timeout is off.
- `hasIdledOut(lastActive, roles, now = new Date())`: true if the limit is above 0 and `now - lastActive` exceeds it.
- `staffCapEndsAt(startedAt, roles)`: the `Date` at which a session must end under the staff lifetime cap (`startedAt + getStaffLifetimeSeconds()`). It returns `undefined` for non-staff or when the cap is off.
- `hasOutlivedStaffCap(startedAt, roles, now = new Date())`: true if `now` is after `staffCapEndsAt`.

## Relationships
- `./config`: supplies `getStaffIdleTimeSeconds` and `getStaffLifetimeSeconds`, the configured values behind both checks.
- `@types` (`src/types/auth-context.ts`, re-exported via `src/types/index.ts`): provides the `AuthContext['roles']` type that every function takes.
- The other neighbors (`account-view.ts`, `cookie-strategy.ts`, `family-liveness.ts`, `listing.ts`) are not imported here, so this file shows no direct interaction with them.

## Notes
- The functions are pure apart from reading config and defaulting `now` to the current time, so tests can pass `now` explicitly.
- A return value of `0` or `undefined` means the rule doesn't apply, not that the session has expired.
- `staffCapEndsAt` is meant to be read on every request, so a customer promoted mid-session is capped from their next request.
- `startedAt` is when the session family signed in. A refresh keeps it.
- Both comparisons are strict (`>`), so a session exactly at the limit or the cap end has not yet expired.
