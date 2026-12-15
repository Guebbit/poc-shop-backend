---
source: src/kernel/ability.ts
source_sha256: 66180e93e5970ca25d634b164cb1af9a9933c39a09debb7ec82b48299297eb2f
context_sha256: 7516f0b52d615454beab0afddfee77b44eaa16ec2e63f65111af7085b7b01f7e
generated_at: 2026-12-14T11:18:43.354883+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/ability.ts

## Purpose
Turns a resolved `Caller` into a CASL `Ability`, the object every authorization question is asked of. It is built per request from the rules the caller's role holds. CASL lets the same rules compile into a database query and pack for the browser. Rule keys come from `shared/authorization-keys.generated.yaml`, which the PHP twin reads byte-for-byte identically.

## Key elements
- `Ability` – type alias for `MongoAbility`.
- `buildAbility(caller)` – emits one `can(action, subject, conditions)` per effective declared rule.
  - It also emits each action the rule implies (`IMPLIED_ACTIONS`, e.g. `display` also answers `read`).
  - Tenant-scope callers get `tenantId` from the caller on every rule.
  - The system actor (`caller.system`) gets no conditions at all.
  - It never emits `can('manage', …)`.
- `holds(caller, action, subject)` – the route-guard question: does the caller hold a rule for this action on this subject? It checks the literal held rule ids, not CASL's collapsed `can`. A plain action is also answered by a staff action that implies it, via the `IMPLIED_BY` inverse map built once at module load.
- `holdsSet(caller, setName)` – true if the caller holds every rule in a named `PERMISSION_SETS` entry. `caller.unrestricted` callers hold every set, and an unknown set name is held by nobody.
- `heldRules(caller)` – the `ReadonlySet` of rule ids the caller effectively holds.
- `permitsOnRows(caller, subjectName, actions)` – builds the ability once and returns a function from a row to a per-action boolean record. Rows are tagged with CASL `subject()` and given the caller's `tenantId`.
- `resolveConditions` and `effectiveRules` (internal) – substitute `$caller.<field>` placeholders, and filter the caller's permissions to the caller's own scope.

## Relationships
- Imports `findRule`, `isRuleId`, `IMPLIED_ACTIONS`, `PERMISSION_SETS`, `ruleId` and related types from `src/kernel/permissions.ts`, which is the declared-rule catalogue.
- Comments tie it to `src/kernel/access/query.ts`:
  - Both fail closed on empty or unresolved input.
  - `src/kernel/access/query.ts` coerces `userId` for the system actor.
  - Which rows survive a read is that file's job.
- `heldRules` is documented as what the role-matrix docs generator (`scripts/docs/generate-role-matrix.ts`) reads.
- The route-guard questions (`holds`, `holdsSet`) serve callers such as the authorization middleware and the module services listed as graph neighbors. The file itself doesn't show which neighbors call which export.

## Notes
- **Fail closed:** if a `$caller.<field>` placeholder resolves to `undefined`, `null` or `''`, the rule is dropped. Emitting it would produce a filter like `{ userId: null }`, which matches every unowned row.
- **Scope filtering:** `effectiveRules` drops rules whose scope differs from the caller's scope. A role seeded with other-scope rules is therefore inert.
- **Read vs. display:** `read` means own rows and `display` means every row. Every signed-in account holds the plain `read`, so guards should ask for the staff action (`display`).
- **No wildcard for admins:** `admin` is not special-cased in `buildAbility`. It lists every declared tenant rule by name, so an action nothing declares, such as an `AuditLog` write, is denied to everyone.
- **System actor:** its id is the literal string `'system'`, so its rules carry no conditions. Resolving an own-rows condition against it would bake that string into a Mongo filter. Administrators are not exempt from conditions.
- **Tenant source:** the tenant always comes from the resolved caller, never from a request parameter or the keys file.
