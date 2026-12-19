# Repo Context

_Canonical 2brain context source for AI editors._

## Core Artifacts
- `.2brain/graphify-out/GRAPH_REPORT.md` — structural and semantic code graph report
- `.2brain/EXECUTION.md` — runnable build/test/CI/migration knowledge
- `.2brain/llm-wiki/` — per-file machine-oriented pages, one per source file (page path = source path + `.md`)
- `.2brain/modules/` — human-oriented module notes, mirrored into Obsidian
- `.2brain/arch/` — component/topic pages with Mermaid diagrams
- `.2brain/repo-index.json` — semantic retrieval index backing `2brain query` (a query backend, not a document to open directly)

## Where to look

- **First contact with an unfamiliar codebase** → `.2brain/llm-wiki/OVERVIEW.md` for orientation, then `.2brain/modules/target-repo_INDEX.md` for the module map.
- **Editing or reading a source file** → read `.2brain/llm-wiki/<path>.md` first (page path = source path + `.md`). It carries the file's purpose, key elements, graph neighbours, and gotchas not in the source.
- **"How is this structured?" / "where does X live?"** → `.2brain/arch/overview.md`, then the component page it points to.
- **"How do I run / build / test / deploy this?"** → `.2brain/EXECUTION.md`.
- **"How does X reach Y?" / "what depends on X?"** → `2brain structure <repo-path> path <fileA> <fileB>` or `show <file>` (JSON, from the dependency graph).
- **Anything else, or you don't know which file** → `2brain query <repo-path> "question"`.

Artifacts describe commit `411d7d2f05bb1e4d78404ea10b0859c026d063e6`. Before relying on a wiki page, check its source: `git diff --quiet 411d7d2f05bb1e4d78404ea10b0859c026d063e6 -- <file>` (and `git status` for uncommitted edits). Changed → prefer the source for that file and say so. Unchanged → trust the page.

## Most-used code
Change these with care — widely depended on:
<<<<<<< HEAD
- `setupTestDb()` (496 edges)
- `createUser()` (477 edges)
- `api()` (435 edges)
- `createProduct()` (374 edges)
- `t` (370 edges)
- `catchAs()` (336 edges)
- `generateReject()` (287 edges)
- `successResponse()` (266 edges)
- `asStub()` (262 edges)
- `refused()` (253 edges)
=======
- `api()` (252 edges)
- `asStub()` (227 edges)
- `setupTestDb()` (208 edges)
- `t` (192 edges)
- `createUser()` (192 edges)
- `setEnvironment()` (155 edges)
- `catchAs()` (143 edges)
- `Logger` (142 edges)
- `successResponse()` (125 edges)
- `generateReject()` (125 edges)
>>>>>>> core

## Cross-cutting flows
- Scheduled workflows that report red runs through notify-failure
- Mutation sweep pipeline
- Compose base plus dev and production overlays
- Local observability pipeline (OTel Collector, Tempo, Prometheus scrape, service graph)
- Alert rules bundle, root sources and promtool tests
- Account session subsystem pages (modes, step-up, strategy port)
- Two-factor account security controls
- Audit trail write and read path
- Checkout safety pipeline: price check, order placement, conditional cart clear
- Late preorder, backorder and lost-parcel promise handling
- Exactly-once stock reservation correctness (conditional claim, ledger, counter table)
- Invoice, credit note and correction lifecycle with VAT rule
- SSE stream pattern shared by notifications and observability
- Order cancel flow: doors, lifecycle, refund and mails
- Offline and bank-transfer settlement flow
- Refund lifecycle from record to settlement, failure and reversal
- Return withdrawal, deadline and refund flow
- Shop-tasks staff work flow (to-dos, notices, digest, badge)
- Task opened, due-soon and overdue reminder flow
- Webhook delivery safety (lease, auto-disable, SSRF, signing)
- Zammad erasure and retention deletion flow
- Restore and erasure re-application flow
- Backup run pipeline (dump, restic, heartbeat)
- Observability stack documentation set
- Backup toolchain (restic, rclone, mongo tools)
- Deployment path documentation
- Generation and regeneration workflow docs
- HTTP API contract conventions (success, errors, sorting, field limits)
- Application boot chain
- Analytics emit, consent and provider pipeline
- Rule, permission set, role authorization model
- Account erasure, ledger and backup restore flow
- Free-text fields with their own end-date clock
- Order personal-data retention flow (register, due table, invoice clock)
- Attack-defence family pages indexed by the A-to-Z catalog
- Session credential lifecycle defences
- Conditional-write defence against races and replays
- Request-bounding controls against denial of service
- Log and span redaction sharing one sensitive-field list
- Upload pipeline: declared type, byte sniff, re-encode
- Seven recording signals and their destinations
- Image upload quarantine, digest and writeback flow
- Module manifest, extension points and collectors
- Transactional outbox delivery flow
- Job dispatch, retry and parking flow
- Redis response cache key, scope and refresh path
- Rate-limit budgets: global, api-key and upload limiters
- Observability pipeline: logs, metrics and traces into Grafana
- Conditional write protocol: ETag, editRevision and If-Match
- Staff troubleshooting pages for refunds, returns, orders and delivery
- App-code workloads sharing the app image, env ConfigMaps, secrets and data claim
- Public traffic path: Gateway, HTTPRoute, media and app Services
- Public traffic path: Gateway, HTTPRoute, allow-gateway policies
- Local kind rig: cluster, Envoy proxy, GatewayClass, overlay
- Audit skills governed by shared RULES.md
- API standards registry consumed by api-http and api-style
- Compliance registry consumed by backend and frontend audits
- Audit skills governed by shared RULES.md
- Authorization keys assembly pipeline and conformance cases
- Spectral contract lint rulesets
- Authorization roles merged from root and module fragments
- Cookies merged from root and account module
- Frontend links merged from root and account module
- Per-module authorization rules merged into generated role grants
- Module alert fragments joined into the Prometheus alert bundle
- Modules the cart checkout depends on
- Inventory hold-expiry flow (alert, domain event, module job)
- SSE stream contracts (notifications, observability)
- Orders purchase-hold review flow
- Payments money alerts and their tests
- Payment events: outbox domain events, webhooks, REST contract
- Critical step-up for money-moving actions
- User erasure event and webhook flow
- Webhook delivery, retry and auto-disable flow
- Zammad hand-over and erasure sweeps with their alerts
- Favicon and app icon set of the teal g logo
- Seed original full-size JPEG photos
- Seed thumbnails v1 WebP batch
- Seed thumbnails v1 stock photo batch
- PaymentProvider port contract members
- Entry points converging on the single settlement
- Idempotency and money-safety rules preventing double money movement

## Index Metadata
- Provider: `claude-code`
- Model: `claude-sonnet-5-5`
<<<<<<< HEAD
- Index revision: `f2ff059e27be600df61e47ebe583321552a32a9f53db98a42e801dfc6d9d13de`
- Indexed chunks: `23781`
=======
- Index revision: `6a561e746e91c897b35dd8844ffaf1a4a4616ffe63b4f46afdd63f9c01355ed2`
- Indexed chunks: `14812`
>>>>>>> core
- Memory entries: `0`

## Query
- Semantic query: `2brain query <repo-path> "your question" --top-k 5`
- Structure (how things connect, JSON): `2brain structure <repo-path> overview`, `find <words>`, `show <file-or-symbol>`, `path <from> <to>`
- Add durable memory: `2brain remember <repo-path> "fact/decision/runbook" --kind fact`

