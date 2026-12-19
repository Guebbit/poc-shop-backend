---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: shared/
<<<<<<< HEAD
files: 52
updated: 2026-12-15T06:49:35.035249+00:00
=======
files: 26
updated: 2026-12-19T06:42:35.931706+00:00
>>>>>>> core
---

# shared/

## Purpose

<<<<<<< HEAD
`shared/` is the language-neutral source of truth that lets two backends, `boilerplate-node-backend` and `boilerplate-php-laravel-backend`, behave identically. It holds declarative data (permissions, roles, cookies, defaults, rate limits, metrics, jobs, and similar), API contracts (OpenAPI and AsyncAPI), and shared test-case tables. Several of these files are committed byte-for-byte in both repos. Many are also generated, or feed generated code, through `npm run regenerate`.

## Key parts

- **`rules/`**: declarative project rules, kept as data instead of code.
  - Authorization: `authorization-roles.root.yaml` is hand-written. `authorization-roles.generated.yaml` is merged from it plus each module's `authorization-roles.yaml`. Both backends' seeders read the generated file.
  - Operational config: `defaults.yaml` (default numbers, each overridable by an env var), `rate-limits.yaml`, `outbox.yaml`, `jobs.yaml` (becomes generated TypeScript and `docker/crontab`), and `metrics.yaml`.
  - Data protection and uploads: `cookies.root.yaml` and `cookies.generated.yaml`, `log-redaction.yaml`, `images.yaml` (magic-number image validation, SVG excluded), and `audit-actions.yaml`.
  - Frontend links: `frontend-links.root.yaml` and `frontend-links.generated.yaml`, which are also synced to the paired frontend.
  - `rules/schemas/`: JSON Schemas for the generated rule files.
- **`authorization-keys.generated.yaml`**: the single bundle of every permission rule and action. It is spliced from per-module `authorization.yaml` fragments plus a root residual. Roles can only reference rules declared here.
- **`contracts/`**: API and lint contracts.
  - `openapi.root.yaml` holds the API-wide conventions and shared error codes.
  - `asyncapi.root.yaml`, `asyncapi.domain-events.yaml` and `asyncapi.workers.yaml` cover events and job queues that belong to no module.
  - `authorization-keys.root.yaml` and `authorization-keys.kernel.yaml` hold the root and `core` permission declarations. The kernel file covers the `Translation` subject.
  - The `spectral.*.yaml` files are lint rulesets for the OpenAPI and AsyncAPI contracts, for whole documents, single module fragments, and US-English names.
- **`cases/`**: data tables that each backend runs against its own implementation. Topics:
  - authorization (mostly deny cases)
  - crypto vectors (test-only keys)
  - env booleans
  - money
  - email normalization
  - outbox backoff
  - permission-model version
  - rate-limit keys
  - request headers
  - security headers
  - SSRF policy

## How it connects

- **`src/modules/`** (including `account`, `cart` and `delivery`): each module contributes fragments such as `authorization.yaml`, `authorization-roles.yaml`, `cookies.yaml`, `openapi.yaml`, `asyncapi*.yaml` and `module.yaml`. These are merged with the `shared/` roots. Modules also declare their own jobs and rate limits in `module.yaml`.
- **`scripts/`**: `npm run regenerate` and the lint commands produce the `*.generated.*` files and run the Spectral rulesets. `sync:frontend` copies files such as the frontend links to the paired frontend.
- **`src/infrastructure/`**: runtime code reads names and lifetimes from these files. Examples are cookie settings, the log scrubber's secret list, and metrics and rate-limit definitions. Some files (`outbox.yaml`, `jobs.yaml`) are turned into generated TypeScript under `src/kernel/`.
- **`docs/` and `docs/understand/`**: documentation links to these files, for example `data-protection.md` linking to the cookie catalogue.

## Where to start

- `shared/rules/authorization-roles.root.yaml` together with `shared/contracts/authorization-keys.root.yaml`: they show how permissions and roles are modelled as data and how the generated bundles are assembled.
- `shared/cases/authorization.cases.yaml`: it shows how the "shared data, tested by each twin" pattern works in practice.
=======
`shared/` holds the language-neutral artifacts that the Node backend (`boilerplate-node-backend`) and the PHP/Laravel backend (`boilerplate-php-laravel-backend`) both use. Most of it is committed byte-identical in both repositories. It has three parts: the permission vocabulary, the API contracts and their lint rules, and data-only test-case tables that each backend must answer identically. It also holds the demo login personas.

## Key parts

- **Permission catalogue**
  - `authorization-keys.generated.yaml` is the single catalogue of rules, actions, scopes and step-up tiers.
  - `npm run regenerate` builds it from per-module `authorization.yaml` fragments plus `contracts/authorization-keys.root.yaml`. That root file holds the action vocabulary, scopes, step-up windows and splice markers.
  - `contracts/authorization-keys.kernel.yaml` declares the `Translation` subject rules owned by `core`.
  - `--check` fails the build if the bundle drifts from its fragments.
- **API contracts (`contracts/`)**
  - `openapi.root.yaml` is the OpenAPI 3.1.0 root. It holds the API-wide `info`, conventions and the error-code catalogue for codes that belong to no module. Module fragments are bundled into it.
  - `asyncapi.root.yaml` is the AsyncAPI preamble and holds no channels.
  - `asyncapi.workers.yaml` covers the `worker.*` queues (email delivery, image digesting).
  - `asyncapi.domain-events.yaml` declares only the outbox's own `outbox.event_dead`. Other domain events live in each emitting module.
- **Spectral lint rulesets (`contracts/spectral.*.yaml`)**
  - `spectral.yaml` is the main OpenAPI gate.
  - `spectral.modules.yaml` lints a single module's OpenAPI file.
  - `spectral.asyncapi.modules.yaml` lints a single AsyncAPI section.
  - `spectral.asyncapi.names.yaml` checks US English spelling of names.
- **Shared test cases (`cases/*.cases.yaml`)**
  - These are data tables that every implementation loads and must satisfy. Many pair a deny, redact or other negative case with a control case that bounds it.
  - Authorization: `authorization.cases.yaml` and `permission-model-version.cases.yaml`.
  - Crypto: `crypto.cases.yaml`, whose ciphertexts were sealed by independent `node:crypto` code, so no twin checks itself against its own output.
  - Security and transport: `security-headers`, `ssrf`, `request-headers`, `rate-limit-keys` and `normalize-email`.
  - Logging and environment: `log-redaction` and `env-booleans`.
  - Money and queues: `money` and `outbox-backoff`.
- **Scenarios (`scenarios/`)**
  - `personas.root.yaml` is the root set of demo accounts. Modules add their own persona files.
  - `personas.generated.yaml` is the merged output of `npm run regenerate` and must not be edited by hand.
  - `schemas/personas.generated.schema.json` is a generated JSON Schema for validating persona fixtures.

## How it connects

The dependency graph links `shared/` to `src/`, `shared/rules/`, `scripts/audit/`, and the module folders `access`, `account`, `api-keys`, `audit-logs`, `locales`, `notes`, `observability`, `users` and `webhooks` under `src/modules/`. The documented evidence supports only the following relationships:

- Modules contribute fragments that are merged into the generated files here. These are `src/modules/<name>/authorization.yaml`, `openapi.yaml`, `asyncapi.yaml`, `asyncapi.domain-events.yaml` and persona files. `npm run regenerate` and the bundler do the merging.
- The generated bundles are produced by the build tooling and checked with `--check`.
- The Spectral rulesets are run through `npm run lint:openapi:modules`, `lint:asyncapi:modules` and `lint:asyncapi:names` against module and bundled contracts.
- `src/` implementations are checked against the case tables. The cases cover the money exponent table that stays in `money.ts`, and the permission and logging behavior.

The sources don't say how `shared/rules/` and `scripts/audit/` use these files, so this page doesn't describe that.

## Where to start

- `authorization-keys.generated.yaml`, together with `contracts/authorization-keys.root.yaml`. They define the permission vocabulary that both backends depend on, and show the root-plus-fragments pattern behind the other generated files.
- `cases/authorization.cases.yaml`. It is a good example of how the shared case tables work, including the deny-heavy design where each `allow` acts as a control.
>>>>>>> core

## Connected modules
```mermaid
flowchart LR
    m_shared["shared/"]
    m_docs["docs/<br/>79 files"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scripts["scripts/<br/>124 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_cart["src/modules/cart/<br/>82 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_shared --- m_docs
    m_shared --- m_docs_understand
    m_shared --- m_scripts
    m_shared --- m_src_infrastructure
    m_shared --- m_src_modules
    m_shared --- m_src_modules_account
    m_shared --- m_src_modules_cart
    m_shared --- m_src_modules_delivery
    style m_shared stroke-width:3px
```

[[target-repo_docs|docs/]] · [[target-repo_docs_understand|docs/understand/]] · [[target-repo_scripts|scripts/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_cart|src/modules/cart/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]]

## Files
<<<<<<< HEAD
- `shared/authorization-keys.generated.yaml` — The single bundle of every permission rule and action in the system, shared byte-for-byte between `boilerplate-node-backend` and `boilerplate-php-laravel-backend`. It is generated: `npm run regenerate` splices it from per-module fragments (`src/modules/<name>/authorization.yaml`) plus a root residual for app-level `core` rules. It exists so that roles stay data while permissions stay code. A role can only reference rules declared here, so a rule nothing checks can never be granted.
- `shared/cases/authorization.cases.yaml` — A backend-agnostic table of authorization cases that both `boilerplate-node-backend` (CASL) and `boilerplate-php-laravel-backend` (an evaluator over `spatie/laravel-permission`) must answer identically. The file is committed byte-for-byte in both repos, and each repo runs every case against its own implementation. It is mostly deny cases. Each `allow` is a control for a neighbouring `deny`, showing the deny came from the rule and not from an evaluator that refuses everything.
- `shared/cases/crypto.cases.yaml` — Shared, language-neutral test vectors for the crypto and secrets layer. Each implementation ("twin") must reproduce or open the values here using its own code. Ciphertexts were sealed with a fixed IV by independent `node:crypto` code, so no twin validates itself against its own output. All keys and secrets are TEST-ONLY and public. Ciphertext never moves between twins; only the formats must match.
- `shared/cases/env-booleans.cases.yaml` — A shared, data-only table of test cases defining how a single word is read as a boolean when it comes from an environment variable, a query string or a form field. Each case gives an input `word` and the expected result, so every implementation can be checked against the same rules. The header comment states that matching is trimmed and case-insensitive.
- `shared/cases/money.cases.yaml` — A shared, language-neutral table of test cases that pins down how money is handled: currency exponents, text and number conversion to minor units, formatting back to decimal text, fit checks, apportionment, and rate scaling. The header says both sides must read these cases the same way. The ISO 4217 exponent table itself lives in `money.ts`. This file records the expected behavior of that table, not the table.
- `shared/cases/normalize-email.cases.yaml` — A shared, data-driven test-case table for an email-to-mailbox normalizer. The mailbox is the address's delivery target and is used only to bucket budgets (e.g. rate limits), never to store or compare accounts. Each case pairs an input `email` with its expected `mailbox`.
- `shared/cases/outbox-backoff.cases.yaml` — Table of test cases defining the expected retry delay for the outbox dispatcher. Given the number of failed dispatches, it gives the milliseconds to wait before the next attempt. The backoff is 5 s, doubling each time, capped at 1 hour, with no jitter. It is language-neutral data, so any implementation can be checked against the same expectations.
- `shared/cases/permission-model-version.cases.yaml` — A shared YAML test-case fixture for the "permission-model version" a client uses to cache its rules. The version is the first 4 bytes of `sha256(sorted rule ids joined by "\n")`, read as a big-endian unsigned integer. Implementations in different languages can run the same cases to check that they produce identical versions.
- `shared/cases/rate-limit-keys.cases.yaml` — A shared, data-driven test-case table describing how a request is bucketed by a rate-limit budget. Each entry gives inputs (IP, optional request body, optional pseudonym root) and the expected bucket key, so any implementation can be checked against the same expectations.
- `shared/cases/request-headers.cases.yaml` — A shared, data-driven test-case table for two HTTP request-header readers: `If-Match` (RFC 9110 §13.1.1) and `x-request-id`. Each entry gives an input header and the expected parse result, so implementations can be checked against one definition of the behavior.
- `shared/cases/security-headers.cases.yaml` — A declarative list of test cases describing the security headers every HTTP response must carry, regardless of route. The headers come from `installSecurity` using helmet's defaults. The "twin" implementation is expected to set the same headers with the same values, so this one file serves as a shared contract for both.
- `shared/cases/ssrf.cases.yaml` — A declarative, language-neutral test-case table for the outbound-call (SSRF) policy: what a server-side request may reach. The policy is https only, port 443 unless the operator allows more, and an address allowlist that admits only ordinary public unicast space, so special-purpose ranges are refused without being enumerated. All cases use literal IPs, so none needs DNS.
- `shared/contracts/asyncapi.domain-events.yaml` — AsyncAPI 3.0.0 contract for domain events that belong to no module. Currently it declares only the outbox's own `outbox.event_dead`. Every other event is declared by its emitting module in `src/modules/<module>/asyncapi.domain-events.yaml`, and the bundler merges those into this section. It is backend-only: it never reaches the public AsyncAPI document the paired frontend receives, because a domain event is not a promise to an API client (webhook events are).
- `shared/contracts/asyncapi.root.yaml` — The preamble of the service's AsyncAPI 3.0.0 contract. It declares facts about the service itself (version, application `id`, `info` prose, tags, default content type) once, so domain modules don't restate them. It is the async twin of `openapi.root.yaml`.
- `shared/contracts/asyncapi.workers.yaml` — A standalone AsyncAPI 3.0.0 document for the `worker.*` job queues that belong to no domain (e.g. sending email, digesting images). It sits beside the root contract rather than inside a module, because these queues make sense even in an app with no modules. Webhook delivery is deliberately excluded: it is webhooks' own queue (`src/modules/webhooks/asyncapi.internal.yaml`).
- `shared/contracts/authorization-keys.kernel.yaml` — Declares the authorization keys (rules) and permission sets owned by the `core` module for the `Translation` subject. It makes translating an entity's fields a separately gated permission. A translator can reword content without gaining the ability to change the underlying entity's values.
- `shared/contracts/authorization-keys.root.yaml` — The root residual of the generated authorization "bundle": the single declaration of every permission rule and permission set. `npm run regenerate` splices it together with one fragment per owning module; this file contributes the vocabulary, scopes, step-up tiers, and the app-level `core` rules. It is committed byte-identical in `boilerplate-node-backend` and `boilerplate-php-laravel-backend`, so both backends share one permission model.
- `shared/contracts/openapi.root.yaml` — The root OpenAPI 3.1.0 document ("Boilerplate API", version `0.1.0`, AGPL-3.0-or-later) for a codegen-oriented contract meant for multi-project, multi-language use (client/server stubs, DTOs, SDKs). It holds the API-wide conventions (language negotiation, success shapes, error format) and the error codes that belong to no single module. Each module contributes its own `openapi.yaml` fragment, and a bundler merges those with this root.
- `shared/contracts/spectral.asyncapi.modules.yaml` — A Spectral ruleset (run by `npm run lint:asyncapi:modules`) for linting individual sections of the AsyncAPI contract on their own: each `src/modules/<name>/asyncapi.yaml` and `shared/contracts/asyncapi.workers.yaml`. Each section is a complete AsyncAPI document but not a complete API, so this ruleset turns off only the rules that ask a section to restate service-wide facts. It is the async counterpart of `spectral.modules.yaml`.
=======
- `shared/authorization-keys.generated.yaml` — The single catalogue of every permission rule, action, scope and step-up tier in the system. It is generated by `npm run regenerate` from per-module fragments (`src/modules/<name>/authorization.yaml`) plus a root residual for app-level `core` rules. It is committed byte-identical in the Node and Laravel backends so both share one permission vocabulary. `--check` (wired into `complete`) fails the build if the bundle drifts from its fragments.
- `shared/cases/authorization.cases.yaml` — A language-neutral table of authorization test cases that both backends (`boilerplate-node-backend`, using CASL, and `boilerplate-php-laravel-backend`, using an evaluator over `spatie/laravel-permission`) must answer identically. The file is committed byte-for-byte in both repositories, and each runs every case against its own implementation. It deliberately favors deny cases. Each `allow` exists as a control proving that the neighbouring `deny` came from the rule and not from an evaluator that refuses everything.
- `shared/cases/crypto.cases.yaml` — Language-neutral test vectors for the project's crypto and secrets scheme. Each implementation ("twin") loads these cases and must reproduce the digests and subkeys, and open the ciphertexts. The ciphertexts were sealed by independent `node:crypto` code with a fixed IV, so no twin proves itself against its own output. All keys and secrets are TEST-ONLY and public.
- `shared/cases/env-booleans.cases.yaml` — A shared, data-driven test-case table that defines how a single word is read as a boolean when it comes from an environment variable, a query string, or a form field. It pins down the accepted vocabulary so that every implementation consuming the file parses booleans identically.
- `shared/cases/log-redaction.cases.yaml` — A shared, language-neutral table of test cases that pins what a log line hides. It is run by BEnode and by the PHP twin against their own loggers, so both backends redact the same way. Each `redact` case sits next to a `keep` case that bounds it.
- `shared/cases/money.cases.yaml` — A shared, language-neutral table of test cases for money handling, where money is whole minor units (e.g. cents). It pins down how both sides must read the ISO 4217 exponent table, which itself stays in `money.ts`. Exponent 2 is the default; the file records the deviations (JPY/KRW/ISK 0, KWD/BHD/IQD 3, CLF 4) and the currencies where this project deliberately differs from CLDR/`Intl` (HUF, IDR, COP, PKR, LBP are 2 here; IQD is 3).
- `shared/cases/normalize-email.cases.yaml` — A shared, data-driven test-case table for an email-to-mailbox normalizer. The mailbox is the address's delivery target and is used only to bucket budgets (e.g. rate limits), never to store or compare accounts. Each case pairs an input `email` with its expected `mailbox`.
- `shared/cases/outbox-backoff.cases.yaml` — A table of test cases for the outbox retry backoff. Each case gives a 1-based `failedAttempts` count and the expected `delayMs`, the milliseconds to wait after that many failed dispatches. The delay starts at 5 s, doubles on each failure, is capped at 1 h, and has no jitter. The file is data only, so any implementation can be checked against the same expectations.
- `shared/cases/permission-model-version.cases.yaml` — Shared test-case fixtures for computing the "permission-model version", a number a client uses to cache its permission rules. The version is the first 4 bytes of `sha256(sorted rule ids joined by "\n")`, read as a big-endian unsigned integer. Implementations (e.g. in different languages) can load these cases to check they produce identical versions.
- `shared/cases/rate-limit-keys.cases.yaml` — A shared, data-driven table of test cases describing how a request is bucketed by a rate-limit budget. Each case gives an input (IP, optional body, optional root secret) and the expected key, so any implementation of the rate-limit keying can be checked against the same expectations.
- `shared/cases/request-headers.cases.yaml` — A shared, data-only table of test cases for two request-header readers: how a write interprets `If-Match` (RFC 9110 §13.1.1) and how `x-request-id` is handled. Each case supplies a header value and the expected outcome, so any implementation can be checked against the same behavior.
- `shared/cases/security-headers.cases.yaml` — A shared, declarative list of test cases describing the security headers that every response must carry regardless of route. The headers come from `installSecurity` with helmet's defaults. A "twin" implementation sets the same headers with the same values, so both are checked against this one file.
- `shared/cases/ssrf.cases.yaml` — A shared, data-only test-case table for the outbound-call (SSRF) policy: what an outbound call may reach. The policy is https only, port 443 unless the operator allows more. The address rule is an allowlist: only ordinary public unicast space is allowed, so special-purpose ranges are refused without being listed individually. All cases use literal IPs, so none needs DNS.
- `shared/contracts/asyncapi.domain-events.yaml` — AsyncAPI 3.0.0 contract for domain events that belong to no module. Today it declares only the outbox's own `outbox.event_dead`. All other domain events are declared by their emitting module in `src/modules/<module>/asyncapi.domain-events.yaml` and merged into this section by the bundler.
- `shared/contracts/asyncapi.root.yaml` — The preamble of the service's AsyncAPI contract. It holds the facts about the service as a whole (spec version, application `id`, `info` prose, tags, default content type) and deliberately holds no channels. It is the async twin of `openapi.root.yaml`. A bundler merges it with the per-domain sections to produce the full contract and a public one.
- `shared/contracts/asyncapi.workers.yaml` — A standalone AsyncAPI 3.0.0 document for the `worker.*` queues that belong to no domain (email delivery and image digesting). It is the async counterpart of what `openapi.root.yaml` files under `system`. It sits beside the root contract rather than inside a module, because sending an email is a verb that any module may need and the app should still make sense with no modules.
- `shared/contracts/authorization-keys.kernel.yaml` — Declares the authorization keys (rules) and permission sets for the `Translation` subject, owned by the `core` module. It gates reading and writing an entity's translated fields, separately from the entity itself and from `Locale`.
- `shared/contracts/authorization-keys.root.yaml` — This file is the shared, generated root of the permission model: the action vocabulary, scopes, step-up windows, and the splice markers for rules and permission sets. `npm run regenerate` builds the full bundle from this root residual plus one `authorization.yaml` fragment per owning module, and `--check` fails the build if the bundle drifts. The file is committed byte-identical in `boilerplate-node-backend` and `boilerplate-php-laravel-backend`.
- `shared/contracts/openapi.root.yaml` — Root OpenAPI 3.1.0 document ("Boilerplate API", version `0.1.0`, AGPL-3.0-or-later) for a codegen-oriented contract. It holds the API-wide `info` and the conventions that apply to every operation. It also holds the error-code catalogue for codes that belong to no single module. Module-owned fragments are bundled into it.
- `shared/contracts/spectral.asyncapi.modules.yaml` — A Spectral ruleset for linting a single AsyncAPI section on its own (`npm run lint:asyncapi:modules`). Sections such as `src/modules/<name>/asyncapi.yaml` and `shared/contracts/asyncapi.workers.yaml` are complete AsyncAPI documents but not complete APIs. Service-wide facts live once in the root contract document, so this ruleset turns off only the rules that would force each section to restate them.
>>>>>>> core
- `shared/contracts/spectral.asyncapi.names.yaml` — A Spectral ruleset, run via `npm run lint:asyncapi:names`, that checks the machine-read names in the bundled AsyncAPI contract are spelled in US English. It is the AsyncAPI counterpart of the `names-in-us-english-*` rules in `spectral.yaml` (AIP-190, Zalando #103). Only names are checked. Prose is not.
- `shared/contracts/spectral.modules.yaml` — A Spectral ruleset for linting a single module's OpenAPI fragment (`src/modules/<name>/openapi.yaml`) on its own, run via `npm run lint:openapi:modules`. Each module is a valid OpenAPI document but not a complete API, so this file switches off the rules that expect a document to describe the whole deployment.
- `shared/contracts/spectral.yaml` — The main Spectral ruleset for the project's OpenAPI contract. It extends `spectral:oas` and adds house rules that enforce operation and schema naming, explicit security declarations, OpenAPI 3.1 correctness, problem-document error bodies, and request-string length limits. Each rule is set to `error` severity.
- `shared/rules/audit-actions.yaml` — Declares the audit actions that belong to no single module. Guards emit them for requests refused before any domain code saw them, so no module could own them. The file is the source of truth for these action strings.
- `shared/rules/authorization-roles.generated.yaml` — The merged, flat list of preset authorization roles every installation starts with. It is generated by `npm run regenerate` from `shared/rules/authorization-roles.root.yaml` plus every module's `authorization-roles.yaml`, and must not be edited by hand. It is committed byte-identical in the Node and PHP/Laravel backends, and both seeders read it. This makes the two backends produce the same roles, not just the same rule outcomes. Deployments may edit roles after seeding, so they are a starting point and not a schema.
- `shared/rules/authorization-roles.root.yaml` — The hand-written root of the role model: it declares the preset staff and platform roles every installation starts with, plus the `audience` roles (`guest`, `unverified`, `customer`) that describe what a request is before any staff role is added. Modules extend it from their own `authorization-roles.yaml` (roles, grants, descriptions), and `npm run regenerate` merges everything into `shared/rules/authorization-roles.generated.yaml`. That generated file is committed byte-identical in the Node and PHP/Laravel backends, and both seeders read it. This keeps the two backends producing the same installation, not just agreeing on rules.
- `shared/rules/cookies.generated.yaml` — A generated, read-only catalogue of every cookie the backend sets. The header says it is produced by `npm run regenerate` from `shared/rules/cookies.root.yaml` plus every module's `cookies.yaml`, so it must not be edited by hand. The code that sets each cookie reads its name and lifetime from here, and the log scrubber reads the `secret` entries. `docs/understand/data-protection.md` links to it.
- `shared/rules/cookies.root.yaml` — Single source of truth for the cookies the backend sets that no module owns: the session cookie and the sign-in hint cookie. The code that sets them reads the name and lifetime from here, and the log scrubber reads the `secret` ones. `docs/understand/data-protection.md` links to it. Modules that set their own cookies declare them in their own `cookies.yaml`.
- `shared/rules/defaults.yaml` — Holds the plain-number default values that both backends start from. Each value has an environment variable that overrides it. The number in this file is what the setting means when that variable is unset.
- `shared/rules/frontend-links.generated.yaml` — A generated registry of the frontend paths the backend embeds in emails, sitemaps and staff notices. It exists so the backend and the paired frontend agree on routes: a path the router lacks would be a 404 in a reader's inbox. The frontend receives this file too (`sync:frontend`), and its tests walk the router against it. The file must not be edited by hand.
- `shared/rules/frontend-links.root.yaml` — Declares the frontend link paths that no single module owns. The backend uses these paths when building links in mail and sitemaps, under the paired frontend's `/<locale>/` prefix. Each path is the frontend's own route, since a path the router doesn't have would be a 404 in the reader's inbox. For that reason the file is also synced to the frontend (`sync:frontend`), and the frontend's tests walk the router against it.
- `shared/rules/images.yaml` — Declares which raster image formats an upload may be, identified by their leading bytes (magic numbers) rather than the client-supplied `Content-Type`. SVG is deliberately excluded because browsers execute it as XML. It is the source of truth for upload image validation.
- `shared/rules/jobs.yaml` — Declares, as data, the kernel's scheduled jobs that belong to no module. A module's own jobs live in its `module.yaml` under `jobs:` with the same fields. The file is not read at boot. `npm run regenerate` turns it into generated TypeScript for the jobs and, together with module jobs, into `docker/crontab`. What each job runs, its lease and what it needs booted stay in code.
- `shared/rules/log-redaction.yaml` — Declares which field names a log line or trace span must never carry in clear. Keys are compared after normalisation (lowercased, `_` and `-` dropped), so one entry covers every spelling (`new_password`, `newPassword`, `new-password`).
- `shared/rules/metrics.yaml` — Declarative catalogue of every infrastructure metric: its name, kind, help text, label names and (for histograms) buckets. Dashboards and alert rules are written against these names, so they are kept as data. Recording, `collect()` hooks and the registry remain code. A module's own metrics stay in its `metrics.ts`.
- `shared/rules/outbox.yaml` — Declares the transactional outbox's retry-policy defaults as plain data. It is not read at boot: `npm run regenerate` generates a TypeScript file under `src/kernel/` from it, and the PHP twin copies the values from it, so both implementations share one source of truth.
- `shared/rules/rate-limits.yaml` — Declares the kernel's rate-limit budgets as data: the browsing ("global") brake, the api-key brake and the image-upload brake. It is the single declarative source for their names, namespaces, env vars, default maximums, window and audit mode. A module's own budgets live in its `module.yaml` under `rateLimits:`, using the same fields.
- `shared/rules/schemas/audit-actions.generated.schema.json` — A JSON Schema (draft 2020-12) describing the shape of a generated list of audit actions. The filename's `.generated` marker suggests it is produced by tooling rather than hand-edited. It validates that each action has a namespaced identifier and a human-readable description.
- `shared/rules/schemas/authorization-roles.generated.schema.json` — A generated JSON Schema (draft 2020-12) that describes the shape of an authorization-roles configuration document. It defines the roles available in the system, plus the permissions granted to three built-in audiences (guest, unverified, customer). The `.generated` name suggests it is produced by tooling and not meant to be edited by hand.
- `shared/rules/schemas/cookies.generated.schema.json` — A generated JSON Schema (draft 2020-12) that validates a registry of cookies and browser-storage entries. It defines the allowed shape of a document with a single top-level `cookies` object, so each entry must declare its name, who sets it, what it is for, and how necessary it is.
- `shared/rules/schemas/defaults.generated.schema.json` — A generated JSON Schema (draft 2020-12) describing the shape of a `defaults` configuration object. It defines the required keys and value constraints for shared default limits and settings (response cache, idempotency, pagination, images, uploads). The `.generated` name suggests it is produced by tooling rather than edited by hand.
- `shared/rules/schemas/frontend-links.generated.schema.json` — A JSON Schema (draft 2020-12) describing the shape of a generated frontend-links data file. The file name suggests it is itself generated, though the content doesn't say what produces it or what consumes it. It constrains a document that maps link names to URLs or paths, maps staff page names to values, and lists static pages.
- `shared/rules/schemas/images.generated.schema.json` — A generated JSON Schema (draft 2020-12) that validates the shape of an image-rules configuration object. It describes supported image formats, how to detect them from file bytes (magic numbers), and a thumbnail version tag. The filename indicates it is produced by tooling rather than edited by hand.
- `shared/rules/schemas/jobs.generated.schema.json` — A generated JSON Schema (draft 2020-12) describing a configuration object that declares scheduled jobs. It validates a top-level `jobs` map, where each entry defines a job's name, cron-style schedule, summary, and optional staleness threshold. The `.generated` name suggests it is produced by tooling rather than edited by hand.
- `shared/rules/schemas/log-redaction.generated.schema.json` — A generated JSON Schema (draft 2020-12) that defines the shape of the log-redaction rules data. It requires four lists of strings that identify what should be scrubbed from logs. The `.generated` name indicates it is produced by tooling, not written by hand.
- `shared/rules/schemas/metrics.generated.schema.json` — A generated JSON Schema (draft 2020-12) that validates a metrics definition document. It constrains how metrics are declared (naming, kind, help text, labels, histogram buckets) so that malformed definitions are rejected before use.
- `shared/rules/schemas/outbox.generated.schema.json` — A generated JSON Schema (draft 2020-12) that describes the shape of the outbox configuration. It validates an object with a single top-level `outbox` key holding five tuning parameters for an outbox-style retry/delivery mechanism. The `.generated` name suggests it is produced from another source (likely a TypeScript/Zod definition) and should not be edited by hand.
- `shared/rules/schemas/rate-limits.generated.schema.json` — A generated JSON Schema (draft 2020-12) that describes the shape of a rate-limit registry. It validates a single top-level `rateLimits` map whose entries define each named rate limit: its display name, namespace, environment variable override, default maximum, window, bounds description, and audit setting. The `.generated` name indicates it is produced by tooling rather than edited by hand.
- `shared/rules/schemas/semantic-log-names.generated.schema.json` — A JSON Schema (draft 2020-12) that validates a "semantic log names" document: an object mapping camelCase identifiers to non-empty string values. The `.generated` name suggests it is produced by tooling rather than hand-edited.
- `shared/rules/semantic-log-names.yaml` — Single source of truth mapping each camelCase field the code logs to the name it is written with in structured log lines. It uses standard OpenTelemetry semantic-convention names where the spec defines one, and `app.*` for custom attributes, so custom fields never sit on a standard namespace. `traceId` and `spanId` become top-level `trace_id` and `span_id`, matching the OpenTelemetry Logs Data Model and Grafana's Loki → Tempo link.
- `shared/scenarios/personas.generated.yaml` — Generated YAML listing the demo login accounts: who each is, which roles it holds, and what state it starts in. It is produced by `npm run regenerate` from `shared/scenarios/personas.root.yaml` plus every module's own persona file, and must not be edited by hand. The header says ids, images, address books and filler customers stay in `scenarios/` code, and that the paired frontend's browser suite reads logins from the scenario description (`GET /__test/scenario`) rather than keeping a copy.
- `shared/scenarios/personas.root.yaml` — Declares the root set of demo login accounts: who each persona is, which roles it holds, and what state it starts in. `npm run regenerate` merges these accounts, together with any a module adds from its own folder, into `shared/scenarios/personas.generated.yaml`. Passwords are public by design because they only reach demo data and generated API client collections, never a deployed database.
- `shared/scenarios/schemas/personas.generated.schema.json` — A generated JSON Schema (draft 2020-12) describing the shape of the "personas" scenario data: a staff TOTP secret plus a set of named test accounts. It lets tooling validate persona definitions (email, credentials, memberships, account state) before they are used in scenarios. The `.generated` name suggests it is produced from another source rather than edited by hand.

---
[[target-repo_INDEX|← target-repo index]]
