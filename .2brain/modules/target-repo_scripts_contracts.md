---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: scripts/contracts/
files: 47
updated: 2026-12-19T12:53:38.718010+00:00
---

# scripts/contracts/

## Purpose

`scripts/contracts/` builds and checks the repo's contract documents and the files derived from them. A module's contract lives in fragments inside that module, such as `openapi.yaml`, `authorization.yaml` and `cookies.yaml`. The scripts here merge those fragments with a shared root file into bundles, and then generate TypeScript types, tables and JSON Schemas from the bundles. Because each module owns its fragments, deleting a module removes its contract entries too.

## Key parts

- **Registry and CLI**
  - `bundle-registry.ts` is the single list of every bundle.
  - `bundle-kinds.ts` defines the shape each registry entry declares.
  - `build-bundles.ts` is the CLI behind `npm run contracts:bundle`.
  - `fragments.ts` holds the typed readers for module fragments.
  - `generated-file.ts` is the shared write-or-verify helper. Under `--check` it fails when a committed generated file is stale.
- **OpenAPI bundle**
  - `openapi-bundle.ts` runs `redocly bundle` over the per-module documents plus the shared root. It then applies an ordered list of post-bundle steps to the parsed document.
  - `openapi-document.ts` provides the document type and the walk over all operations.
  - The steps include `openapi-extensions.ts` (`x-extends`, via `extends-map.ts`), `fill-enum.ts` (`x-enum-from`), `cookie-auth.ts`, `permission-security.ts`, `image-upload-encoding.ts` and `personal-data-assembly.ts`.
- **AsyncAPI**
  - `asyncapi-bundles.ts` merges whole per-section documents through the YAML AST. It produces the full `asyncapi.yaml` and a public bundle.
  - `asyncapi-section-fragments.ts` and `asyncapi-webhook-events.ts` discover the `webhooks`, `notifications` and `domain-events` fragments.
  - `asyncapi-breaking.ts` classifies breaking changes between two bundles.
  - `check-asyncapi-breaking.ts` is the CLI gate (`npm run check:contracts`). It compares against the bundle built at the merge-base with `origin/main`.
- **Rules and config files (`*-assembly.ts` and `*-bundle.ts` pairs)**
  - These cover alert rules, authorization keys, authorization roles, cookies, frontend links and personas.
  - Each `*-assembly.ts` is pure and returns the file text, so tests can run it over a scratch tree.
  - Each `*-bundle.ts` is a `tsx` script run through `npm run regenerate`. It writes the file, or checks it for staleness with `--check`.
  - Most merge through the YAML AST. `authorization-assembly.ts` splices raw text so every authored byte is kept for the PHP twin.
- **Generators from bundles**
  - `generate-asyncapi-types.ts`
  - `generate-error-codes.ts`
  - `generate-permission-vocabulary.ts` (rendering is in `permission-vocabulary-render.ts`)
  - `generate-redirect-query.ts`
  - `generate-request-content-types.ts` (request media types and the route table used by the 415 and 405 guards)
  - `generate-upload-types.ts`
  - `generate-shared-rule-schemas.ts` (JSON Schemas for the PHP twin, plus `as const` TypeScript files)
  - Several of these exist as byte-identical or hand-synced copies in the frontend repo.
- **Client collections**
  - `client-collections-bundle.ts` generates the Bruno collection from the OpenAPI contract. It is built on demand and `.gitignore`d.

## How it connects

- Fragment inputs come from `src/modules/<name>/`. Examples are `openapi.yaml` and `authorization.yaml` in each module, and the `asyncapi.webhooks.yaml` fragments for webhook events. The notes, observability and payments modules are among those connected.
- The root files and outputs sit under the repo root's `shared/` (`shared/rules/`, `shared/scenarios/`, `shared/contracts/`) and `docker/observability/`. The alert rules file goes to `docker/observability/`. Backends and the PHP twin read the generated rules files at boot.
- `permission-security.ts` reads rules through the kernel in `src/` instead of copying them. `cookie-auth.ts` mirrors the cookie behavior in `src/kernel/middlewares/authorizations.ts`.
- The generators write TypeScript under `src/`, in the `api.generated/` folders. The 415 and 405 guards in `src/infrastructure/http/middlewares/` read the tables that `generate-request-content-types.ts` produces.
- `scenarios/` is connected through the persona bundle (`personas-bundle.ts`), which writes the generated personas file and a names file.
- `scripts/` is the wider scripts area. `check-asyncapi-breaking.ts` uses the same merge-base comparison as `scripts/mutation/run-diff.ts`.

## Where to start

- `bundle-registry.ts`: it lists every bundle this module produces, and each entry points to its builder.
- `openapi-bundle.ts`: it is the clearest example of the fragments-plus-root-plus-ordered-steps pattern. Read `generated-file.ts` next to see how `--check` works.

## Connected modules
```mermaid
flowchart LR
    m_scripts_contracts["scripts/contracts/"]
    m_scenarios["scenarios/<br/>58 files"]
    m_scripts["scripts/<br/>129 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_observability["src/modules/observability/<br/>44 files"]
    m_src_modules_payments["src/modules/payments/<br/>129 files"]
    m_scripts_contracts --- m_scenarios
    m_scripts_contracts --- m_scripts
    m_scripts_contracts --- m_src
    m_scripts_contracts --- m_src_infrastructure
    m_scripts_contracts --- m_src_modules_notes
    m_scripts_contracts --- m_src_modules_observability
    m_scripts_contracts --- m_src_modules_payments
    style m_scripts_contracts stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_scripts|scripts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules_notes|src/modules/notes/]] · [[target-repo_src_modules_observability|src/modules/observability/]] · [[target-repo_src_modules_payments|src/modules/payments/]]

## Files
- `scripts/contracts/alert-rules-assembly.ts` — Builds the text of the two generated Prometheus alert files, `prometheus.alert-rules.yaml` and `prometheus.alert-rules.test.yaml`. Each is assembled from a root file plus one fragment per module (`alerts.yaml` and `alerts.test.yaml`). The logic is pure, so tests can run it over a scratch tree. The script that writes the files is `./alert-rules-bundle`.
- `scripts/contracts/alert-rules-bundle.ts` — A `tsx` script, run via `npm run regenerate`, that produces the Prometheus alert-rules file and its test file in `docker/observability/`. Both are assembled from a root file plus one fragment per module. With `--check`, it asserts that the committed files are not stale instead of writing them.
- `scripts/contracts/asyncapi-breaking.ts` — Holds the classification half of the AsyncAPI breaking-change check: given two dereferenced AsyncAPI documents, it returns the changes a subscriber would feel, minus breaks the maintainers have explicitly acknowledged. It is split out of `check-asyncapi-breaking.ts` so tests can import it without triggering the CLI's top-level git and process-exit flow.
- `scripts/contracts/asyncapi-bundles.ts` — Builds the realtime (AsyncAPI) contract bundles by merging one whole AsyncAPI document per section into a root document. Two bundles come from one set of sources: `asyncapi.yaml` holds every channel the service has, and a second, public bundle holds only the channels an API client can reach. The split is a per-section scope, so both bundles describe a channel identically. It deliberately does not use `asyncapi bundle`, which dereferences every `$ref`. That would triple the document and leave the type generator with no refs to follow when it names models. The merge works through the YAML AST, so authored quoting and scalar style are kept.
- `scripts/contracts/asyncapi-section-fragments.ts` — Discovers and merges the AsyncAPI fragments that modules ship for sections they don't own: `webhooks`, `notifications` (notice payloads) and `domain-events` (backend-only). A fragment `src/modules/<m>/asyncapi.<section>.yaml` merges only into that section's document. The file lives separately so the bundler calls it once (`withSectionFragments`) and the discovery rule stays testable.
- `scripts/contracts/asyncapi-webhook-events.ts` — Each module that fires a public webhook owns an `asyncapi.webhooks.yaml` fragment. This file is the thin layer that finds those fragments and lists the event names they declare. The bundler merges the fragments into the AsyncAPI `webhooks` section only, so a deployment without `webhooks` carries none of them, and a deployment without `orders` carries no `order.*` channel. The principle is that a module's contract leaves with the module, as on the OpenAPI side.
- `scripts/contracts/authorization-assembly.ts` — Builds the text of `shared/authorization-keys.generated.yaml` from a root residual file plus one `authorization.yaml` fragment per module (and a kernel/`core` fragment). It is pure, so tests can run it against a scratch tree. The script that writes the file is `./authorization-bundle`. It splices fragments as raw text rather than merging them through the YAML AST (unlike `asyncapi-bundles.ts`). That keeps every authored byte intact, which matters because the PHP twin also reads the file.
- `scripts/contracts/authorization-bundle.ts` — A `tsx` script (run via `npm run regenerate`) that produces `shared/authorization-keys.generated.yaml`, the authorization-keys bundle every backend reads at boot. It assembles the bundle from one fragment per module (`authorization.yaml`) plus a root residual file for app-level rules, so a module's rules disappear when the module is deleted.
- `scripts/contracts/authorization-roles-assembly.ts` — Builds the text of `shared/rules/authorization-roles.generated.yaml` from the root YAML file plus one `authorization-roles.yaml` per module. It is pure (it reads files but writes none), so a test can run it over a scratch tree. The script that writes the output is `authorization-roles-bundle`. Merging goes through the `yaml` AST (`parseDocument`) rather than text, so grants land in lists the root already holds, YAML aliases are respected, and comments are kept.
- `scripts/contracts/authorization-roles-bundle.ts` — A `tsx` script that produces `shared/rules/authorization-roles.generated.yaml`, the committed roles file every backend reads at boot. It is assembled from one root file plus a per-module fragment (`authorization-roles.yaml`). Roles, grants and wording therefore live with their module and disappear when it is deleted. Run it with `npm run regenerate`. Under `--check` it only asserts that the committed file is not stale.
- `scripts/contracts/build-bundles.ts` — CLI script (`npm run contracts:bundle`) that rebuilds the published contract documents (bundles) from their source fragments. Fragments are the source of truth; the bundles are `.gitignore`d outputs read by spectral, orval, Prism and the spec-identity check. The selection logic lives in this script rather than `package.json` because npm appends `--` arguments only to the last command of a chain.
- `scripts/contracts/bundle-kinds.ts` — Defines what a contract bundle is: the shape every entry in `bundle-registry.ts` declares, plus three small operations the CLI and staleness check perform on one (test generated-ness, produce text, read the committed copy). It builds no bundle itself. Each bundle owns its own build mechanism.
- `scripts/contracts/bundle-registry.ts` — Single registry of every contract document this repo produces from sources it owns. The CLI, the staleness check and the cross-cutting test all iterate this list, so adding a bundle means one entry here plus its spec file.
- `scripts/contracts/check-asyncapi-breaking.ts` — A CLI gate (run via `npm run check:contracts`) that fails when the public AsyncAPI bundle, the partner-facing webhook event catalogue, drops or narrows something subscribers already depend on. It compares the bundle on disk against the bundle built at the merge-base with `origin/main`, which is the same "what would this ship" comparison `scripts/mutation/run-diff.ts` uses. The `--base=<ref>` flag overrides the base ref.
- `scripts/contracts/client-collections-bundle.ts` — Generates the Bruno API client collection from the project's OpenAPI contract. The output is a generated file at the repo root. It is built on demand (via `npm run contracts:bundle -- bruno`) and is `.gitignore`d, so ~1.9 MB of derived text stays out of contract diffs. The file is configuration only: traversal, example synthesis and emitters live in `@guebbit/openapi-runnable-collections`. This file supplies the three repo-specific inputs: path ownership, example values, and rejection probes.
- `scripts/contracts/cookie-auth.ts` — A post-bundle step for the OpenAPI contract build that declares `cookieAuth` as a second authentication alternative on every operation that already accepts `bearerAuth`. It also adds a `403` response to unsafe-method operations. This mirrors runtime behavior: in `cookie` mode the `__Host-session` cookie authenticates the same routes a bearer does, and an unsafe request is refused with 403 unless its `Origin` is an allowed frontend origin (`src/kernel/middlewares/authorizations.ts#continueWithCookie`). The step derives the declaration from `bearerAuth` rather than having it written by hand on each operation.
- `scripts/contracts/cookies-assembly.ts` — Builds the full text of `shared/rules/cookies.generated.yaml` from a root YAML file plus one `cookies.yaml` per module. It is pure (reads inputs, returns a string, writes nothing), so tests can run it over a scratch tree. The script that writes the file is `./cookies-bundle`.
- `scripts/contracts/cookies-bundle.ts` — A `tsx` script that generates `shared/rules/cookies.generated.yaml` from a root file (`shared/rules/cookies.root.yaml`) plus one `cookies.yaml` fragment per module. Each module declares the cookies it sets in its own fragment, so a cookie row cannot outlive its module. It runs as part of `npm run regenerate`, and in `--check` mode it verifies the committed file is not stale.
- `scripts/contracts/extends-map.ts` — Reads a fragment's `x-extends` value (`{ <Schema>: [<value or schema name>, ...] }`) in one place, so OpenAPI and AsyncAPI fragments treat a malformed map, a repeated name, or an undeclared variant identically: refused with a thrown error rather than dropped on one side and thrown on the other.
- `scripts/contracts/fill-enum.ts` — Post-bundle step that fills an `enum` a contract fragment declares only by name. A schema is marked with `x-enum-from: <source>` (and optionally `x-enum-also: [...]`), and the bundler replaces the marker with values from a list that lives elsewhere, such as webhook event names taken from each module's `asyncapi.webhooks.yaml`. This avoids copying those values into the OpenAPI fragment, where they would drift.
- `scripts/contracts/fragments.ts` — The single place where build steps read a module's contract fragments from disk. Instead of each step declaring its own throwaway type for the few keys it uses, they share typed readers for the five fragment kinds: `openapi.yaml`, `authorization.yaml`, `authorization-roles.yaml`, `frontend-links.yaml` and `cookies.yaml`. Readers take a file path (and, for one, a modules root) and never use a cache, so tests can feed scratch trees.
- `scripts/contracts/frontend-links-assembly.ts` — Builds the text of `shared/rules/frontend-links.generated.yaml` from a root YAML file plus one `frontend-links.yaml` per module. It is pure (it reads files and returns a string), so a test can run it over a scratch tree. The script that writes the file is `./frontend-links-bundle`. Merging goes through the `yaml` AST (`parseDocument`), not text, so a row keeps the comment written above it in its module.
- `scripts/contracts/frontend-links-bundle.ts` — A `tsx` script that builds `shared/rules/frontend-links.generated.yaml` from a root file plus one `frontend-links.yaml` fragment per module. It is run via `npm run regenerate`. Under `--check` it only asserts that the committed file isn't stale. A module that owns the page a link or staff row points at (otherwise the module that reads it) declares that row in its own fragment, so the row can't outlive the module. The generated file is read by every backend at boot, by the frontend's router test, and by the PHP twin.
- `scripts/contracts/generate-asyncapi-types.ts` — A `tsx` script that generates TypeScript realtime contract types from the bundled root `asyncapi.yaml`, writing them to the path given by `--out`. It exists so the types track the contract. With `--check` it writes nothing and exits 1 on a mismatch. This file is a shared script that exists as two copies that differ (backend and frontend), and fixes must be kept in step by hand. The backend copy also emits queue-payload Zod validators. The frontend copy emits an inlined JSON-Schema map for runtime SSE-frame validation instead.
- `scripts/contracts/generate-error-codes.ts` — A script that reads `x-error-codes` from the root OpenAPI contract and generates a TypeScript file holding an `ERROR_CODES` constants object and an `ErrorCode` union type derived from it. The script is shared byte-identical between a pair of repos (backend and frontend), and both read the same contract file. It uses constants rather than a Zod enum so that adding a code stays additive and not a breaking contract change.
- `scripts/contracts/generate-permission-vocabulary.ts` — A `tsx` script that generates the permission vocabulary module (actions, subjects, rule ids, set names, scopes, step-up tiers, and the subject-to-actions pair map) from `authorization-keys.generated.yaml`. Each item is emitted as a runtime array plus its union type. The same script and render module exist in both the backend and frontend repos (kept in sync by hand), and each writes a `permission-vocabulary` module beside its other generated contract types.
- `scripts/contracts/generate-redirect-query.ts` — A `tsx` script that reads `openapi.yaml` and generates a TypeScript file listing the closed sets of values a redirect can put in its query string. Each `302` response that declares `x-redirect-query` (a map of parameter name to an enum schema) contributes entries. The main case is the OAuth callback's `?error=` codes, which are the only way a client learns why the round trip failed. The enum values are written inline in the fragment, not as a component schema, because the bundler inlines a `$ref` under an `x-` key and prunes the component.
- `scripts/contracts/generate-request-content-types.ts` — A `tsx` script that reads the bundled `openapi.yaml` and generates two backend-only files under `api.generated/`. The first is the request media-type table (`REQUEST_CONTENT_TYPES`), written to the path given by `--out`. The second is a route table (`OPERATION_ROUTES`), written to `operation-routes.ts` in the same folder as `--out`. The runtime guards read these tables, so nothing is parsed or compiled at boot. The 415 content-type guard (`src/infrastructure/http/middlewares/content-type.ts`) uses the first table. The 405 method-not-allowed handler (`src/infrastructure/http/middlewares/method-not-allowed.ts`) uses the second.
- `scripts/contracts/generate-shared-rule-schemas.ts` — A `tsx` script, run as part of `npm run regenerate`, that derives two kinds of committed artifacts from the shared rules files. The first is a JSON Schema for each rules file's Zod schema, so the PHP twin (which has no Zod) can validate with any JSON Schema library. The second is a generated `as const` TypeScript file for rules files that type a union or hold plain numbers, so code imports the TypeScript instead of reading YAML. With `--check`, it reports stale files instead of rewriting them.
- `scripts/contracts/generate-upload-types.ts` — A `tsx` script that reads the bundled `openapi.yaml` and generates a TypeScript file listing the accepted upload media types. The backend's `fileFilter` and the frontend's file picker both read that file, so the contract is the single place the list is written. The output goes beside the backend's other generated contract files under `api.generated/`. The frontend keeps its own copy of this script, which writes under its `contracts/` folder.
- `scripts/contracts/generated-file.ts` — Shared helper that provides the "write-or-verify" tail every contract generator ends with. In normal mode it writes a generated file to disk. Under `--check` it compares the expected text with what is on disk and fails if they differ, so CI can detect stale generated output. The header marks it as a shared script, byte-identical in both repos of the pair.
- `scripts/contracts/image-upload-encoding.ts` — Build-time contract step that writes the accepted upload content types onto every multipart request body carrying an `imageUpload` part. The list is declared once at the document root as `x-image-upload-types` and stamped into each body's `encoding.imageUpload.contentType`, so the hand-copied strings can't drift. The list is API surface (clients must know what to send). The byte signatures that verify it stay server-side in `shared/rules/images.yaml`.
- `scripts/contracts/openapi-bundle.ts` — Builds `openapi.yaml`, the REST contract, from one standalone OpenAPI document per module (`src/modules/<name>/openapi.yaml`) plus a shared root (`shared/contracts/openapi.root.yaml`). It uses `redocly bundle` instead of concatenation. The bundle is parsed once, edited in place by an ordered list of `Step`s (`(document) => void`), and stringified once. No step touches text.
- `scripts/contracts/openapi-document.ts` — The shared foundation for every step that edits the bundled `openapi.yaml`. It defines the document type, the list of HTTP methods an operation can sit under, one parse guard and one walk over all operations. Types and the method list come from `openapi-types`, so no step keeps its own copy of what an OpenAPI document looks like.
- `scripts/contracts/openapi-extensions.ts` — Lets one module extend another module's open enums, `oneOf` unions and objects through its own fragment file, `src/modules/<m>/openapi.<owner>.yaml`. The fragment carries an `x-extends` map plus any schemas a union gains. The owner never names the extension, so deleting the extending module removes its additions. `<owner>` can be `root`, which targets `shared/contracts/openapi.root.yaml`. The step runs on the bundled document, like the other post-bundle steps in `./openapi-bundle`.
- `scripts/contracts/permission-security.ts` — A bundler step that reads the permission names an OpenAPI operation declares in its `security` requirements (the scopes list of `bearerAuth` / `apiKeyAuth`, e.g. `display:Payment`) and writes the error codes those permissions imply into the operation's `x-error-codes`. Fragments therefore never list these codes by hand. Rules are read through the kernel, not copied, so the contract follows the guard's own behaviour.
- `scripts/contracts/permission-vocabulary-render.ts` — The pure half of the permission-vocabulary generator. It parses the shared authorization YAML document (`authorization-keys.generated.yaml`), validates it, extracts the closed lists (actions, subjects, rule ids, sets, scopes, step-up tiers, subject→action pairs), and renders them as a generated TypeScript module. It does no filesystem access, so tests can exercise it directly. It is a shared script, kept identical by hand in both repos of the pair; it is deliberately not in `SHARED_FILES`.
- `scripts/contracts/personal-data-assembly.ts` — Builds the schema for the data export (`POST /account/export`) from what each module declares about its own section. Modules list their contributions under `x-personal-data` in their own `openapi.yaml`. This file adds one property per declared section to the stub `AccountExportResponse` in the `account` module's staged `openapi.yaml`. Removing a module therefore removes its section, and no hand-maintained list is needed.
- `scripts/contracts/personas-assembly.ts` — Builds the text of `shared/scenarios/personas.generated.yaml` by splicing the root file (`personas.root.yaml`) together with one `personas.yaml` fragment per module. It is pure (it reads files but writes nothing), so tests can run it over a scratch tree. The script that writes the output files is `./personas-bundle`.
- `scripts/contracts/personas-bundle.ts` — A `tsx` script, run via `npm run regenerate`, that builds two generated files from the root persona file plus one fragment per module: `shared/scenarios/personas.generated.yaml` and a generated TypeScript names file located at `PERSONA_NAMES_FILE`. With `--check` it asserts that both files are not stale instead of writing them.
- `scripts/contracts/prune-unused.ts` — The last step applied to the bundled OpenAPI document. It removes every component that nothing reaches and every tag no operation uses, so the published contract doesn't keep describing parts of the deployment that were deleted (for example, a security scheme or response that only a removed module's routes used).
- `scripts/contracts/response-headers.ts` — Stamps response headers that no operation writes by hand onto the bundled `openapi.yaml`. The app sets these in middleware before any route runs, so a hand-copied list on every operation would be an unguarded claim that goes stale silently. The two steps run late in `./openapi-bundle`, after the steps that add an operation's own headers, so an operation's own header always wins.
- `scripts/contracts/root-assembly.ts` — Completes the root OpenAPI document from what modules ship on disk. `shared/contracts/openapi.root.yaml` lists only paths no module owns. This file appends every module path, missing tag and `x-tagGroups` family to it, so adding a module needs no edit outside its folder. The assembly is pure: it takes text in and returns text out, and the caller does the disk I/O and the bundling.
- `scripts/contracts/run-with-timeout.ts` — A small wrapper around Node's `execFileSync` that enforces a timeout on nested commands. If a child process hangs, it is killed and a descriptive `CommandTimeoutError` is thrown. A hung child therefore fails the hook instead of freezing it.
- `scripts/contracts/section-order.ts` — Pure helper that decides the order in which a bundle lists its per-module sections. Keeping sections in their historical positions keeps diffs small for the bundle, its PHP twin, and the frontend. The order a bundler supplies is only a preference, not a registry, so nothing has to be kept in sync by hand.
- `scripts/contracts/shared-rules-render.ts` — The pure half of the shared-rules code generator. Given a parsed rules document (from YAML) and a `GenerateSpec`, it produces the text of a generated TypeScript module. It does no filesystem access, so tests can exercise it directly. Prettier formatting happens afterward, outside this file.
- `scripts/contracts/validate-asyncapi.ts` — A standalone `tsx` CLI script that validates one or more AsyncAPI documents using `@asyncapi/parser` with its default Spectral ruleset (`spectral:asyncapi/recommended`). It replaces `asyncapi validate` from the removed `@asyncapi/cli`, keeping the same diagnostics while dropping the CLI's large install size and telemetry. It is run via `npm run lint:asyncapi`.

---
[[target-repo_INDEX|← target-repo index]]
