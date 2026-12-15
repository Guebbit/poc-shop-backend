---
source: src/modules/notifications/services/staff.ts
source_sha256: 07c15d428e554556f9d0ebbee5e3ebbe89ac3d17706c663bd8e382b21324f1de
context_sha256: de68fc14808914d6ae8e25e34594028d1e315964c12854934e594f854ef321ec
generated_at: 2026-12-14T13:09:29.574698+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/services/staff.ts

## Purpose
Implements "work notices" for staff. It finds the members of a site whose role does a given kind of work and who can act today, then writes one notice per recipient. Each notice is deduplicated per situation, however often the event is delivered. Writing the notice row is what counts as telling someone. The optional email is a courtesy: if it can't be queued, the failure is logged and never raised.

## Key elements
- `StaffNotice` (type): what a producer hands over. It has the `tenantId`, a `body` (a code plus ids), a `dedupeKey` (`<kind>:<entity>`), optional `sets`, a `route` and a `link`. The type requires a `link` when `route.email` is `'now'`. Otherwise the link is optional. The caller supplies the routing and the screen, so this module keeps no table of codes.
- `staffRecipients(tenantId, sets)`: asks the access module which members hold the sets, then resolves them to `StaffContact[]` through the users module. An empty `sets` means administrators only. The digest's daily rewrite also uses it.
- `notifyStaff(notice)`: resolves the recipients from `setsOfRoute(route, sets)` and tells them one after another. It returns the number of contacts who could act, whether or not they had already been told. A return of zero means nobody could be reached.
- `notifyStaffMember(userId, notice)`: tells one named user, but only if the users module still returns them as a staff contact. It is meant for the person a task was assigned to.
- `tell` (internal): calls `notificationsCreateStaffOnce` with the severity from the route, the `sets`, the `dedupeKey` and an `expiresAt`. The expiry is `NODE_NOTIFICATIONS_STAFF_TTL_DAYS` days from now. If the write reports it was the first one, the route's email is `'now'` and a link exists, it calls `mailNow`.
- `mailNow` (internal): builds the mail with `staffNoticeEmail(locale, body, link)` and queues it with `enqueueEmail`. It is fire-and-forget (`void`).

## Relationships
- `./inbox`: `notificationsCreateStaffOnce` does the deduplicated write. Its boolean result tells `tell` whether this was the first notice.
- `../staff-routing`: provides `setsOfRoute` and the `StaffRoute`, `StaffLink` and `StaffNoticeBody` types.
- `../config`: `notificationsConfig().NODE_NOTIFICATIONS_STAFF_TTL_DAYS` sets the notice lifetime.
- `../emails`: `staffNoticeEmail` builds the subject, template and data for the "now" mail.
- `@infrastructure/adapters/mailer`: `enqueueEmail` queues the mail.
- `@modules/access`: the access module's `accessService` finds the site members who hold the permission sets.
- `@modules/users`: the users module's `userService` resolves ids to `StaffContact`s (id, email, locale). The `StaffContact` type also comes from here.
- `@domain-primitives/time`: `DAY_MS` is used to compute the expiry.

## Notes
- Recipients are told sequentially on purpose. One failing write must not hide the others' writes behind a parallel rejection.
- Only `email: 'now'` routes send mail from here. The `'digest'` and `'none'` routes only write the notice. The digest mail is not handled in this file.
- A mail goes out only the first time a notice is written. Repeated deliveries with the same `dedupeKey` don't send it again.
- A failed mail never fails the notice. `enqueueEmail` never rejects, so the lint floating-promise rule is disabled on that call.
- The notice stores `sets`, and the person's jurisdiction is read again at display time.
