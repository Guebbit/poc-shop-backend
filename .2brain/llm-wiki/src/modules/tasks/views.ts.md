---
source: src/modules/tasks/views.ts
source_sha256: d0d3199b72cffcd1ad8c4f664ee34777cc2c46763c71e196c3fc06d20119a214
context_sha256: 4de84312f8744de6738bd10c38db6ee653c504d8984d4755112c2262a5dcea55
generated_at: 2026-12-14T14:31:58.012816+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/views.ts

## Purpose
Builds the reader-facing "view" of a stored task: the assignee's username and the list of `actions` the caller's standing allows. It batches the assignee lookup into one query per page and resolves the caller's standing once, so rendering a page of rows doesn't cost one lookup or ability per row.

## Key elements
- `Viewable` (interface): the minimal task facts a viewer needs: `source`, `routeSet`, `status`, and an optional `assigneeId` (string or any object with `toString()`). It works for stored documents and wire objects alike.
- `assigneeNamesOf(ids)`: dedupes the defined ids, then makes a single `userService.search` call with `pageSize` equal to the number of unique ids. It returns a `Map<id, username>`. It skips undefined ids, and an id with no account is simply absent from the map. If no ids are given it resolves to an empty map without querying.
- `viewerOf(caller, names)`: returns `{ of(task) }`. For each task, `of` returns a `TaskView` containing:
  - `actions`, from `actionsOf({ status, mayWork, mayDelete, assigned })`. `mayWork` and `mayDelete` are computed for the caller and task. `assigned` is true when `assigneeId` is defined.
  - `assigneeName`, included only when the assignee's name is found in `names`.

## Relationships
- `@modules/users` (`userService`): used to look up usernames by id in `assigneeNamesOf`.
- `./domain` (`actionsOf`): computes the allowed actions from status and permission flags.
- `./access` (`mayWork`, `mayDelete`): the permission checks on the caller and task.
- `./presenter`: supplies the `TaskView` type that `of` returns.
- `@types`: supplies `Caller`, `TaskStatus` and `TaskSource`.

## Notes
- The intended usage is to call `assigneeNamesOf` once for a page, pass the result to `viewerOf`, then call `.of` on each row.
- `assigneeNamesOf` stringifies ids, so object ids such as ObjectId work and are matched by their string form.
- `assigneeId` is only a presence check for `assigned`. A task counts as assigned even if its name isn't found in `names`.
