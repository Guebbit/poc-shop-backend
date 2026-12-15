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
- `setupTestDb()` (497 edges)
- `createUser()` (479 edges)
- `api()` (435 edges)
- `createProduct()` (376 edges)
- `t` (375 edges)
- `catchAs()` (336 edges)
- `generateReject()` (292 edges)
- `successResponse()` (266 edges)
- `asStub()` (262 edges)
- `refused()` (253 edges)

## Cross-cutting flows
- Scheduled workflows that report red runs through notify-failure
- Mutation sweep pipeline
- Compose base plus dev and production overlays
- Local observability pipeline (OTel Collector, Tempo, Prometheus scrape, service graph)
- Alert rules bundle, root sources and promtool tests
- Account session subsystem pages (modes, step-up, strategy port)
- Two-factor account security controls
- Checkout safety pipeline: price check, order placement, conditional cart clear
- Audit trail write and read path
- Exactly-once stock reservation correctness (conditional claim, ledger, counter table)
- Late preorder, backorder and lost-parcel promise handling
- Invoice, credit note and correction lifecycle with VAT rule
- Order cancel flow: doors, lifecycle, refund and mails
- Offline and bank-transfer settlement flow
- SSE stream pattern shared by notifications and observability
- Entry points converging on the single settlement
- Refund lifecycle from record to settlement, failure and reversal
- Return withdrawal, deadline and refund flow
- Shop-tasks staff work flow (to-dos, notices, digest, badge)
- Task opened, due-soon and overdue reminder flow
- Webhook delivery safety (lease, auto-disable, SSRF, signing)
- Backup run pipeline (dump, restic, heartbeat)
- Zammad erasure and retention deletion flow
- Restore and erasure re-application flow
- Observability stack documentation set
- Backup toolchain (restic, rclone, mongo tools)
- Deployment path documentation
- HTTP API contract conventions (success, errors, sorting, field limits)
- Generation and regeneration workflow docs
- Application boot chain
- Analytics emit, consent and provider pipeline
- Rule, permission set, role authorization model
- Order personal-data retention flow (register, due table, invoice clock)
- Free-text fields with their own end-date clock
- Account erasure, ledger and backup restore flow
- Seven recording signals and their destinations
- Module manifest, extension points and collectors
- Image upload quarantine, digest and writeback flow
- Transactional outbox delivery flow
- Job dispatch, retry and parking flow
- Redis response cache key, scope and refresh path
- Rate-limit budgets: global, api-key and upload limiters
- Observability pipeline: logs, metrics and traces into Grafana
- Conditional write protocol: ETag, editRevision and If-Match
- Attack-defence family pages indexed by the A-to-Z catalog
- Conditional-write defence against races and replays
- Session credential lifecycle defences
- Upload pipeline: declared type, byte sniff, re-encode
- Log and span redaction sharing one sensitive-field list
- Request-bounding controls against denial of service
- App-code workloads sharing the app image, env ConfigMaps, secrets and data claim
- Public traffic path: Gateway, HTTPRoute, media and app Services
- Staff troubleshooting pages for refunds, returns, orders and delivery
- Public traffic path: Gateway, HTTPRoute, allow-gateway policies
- Local kind rig: cluster, Envoy proxy, GatewayClass, overlay
- Favicon and app icon set of the teal g logo
- Seed original full-size JPEG photos
- Seed thumbnails v1 WebP batch
- Seed thumbnails v1 stock photo batch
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
- Orders purchase-hold review flow
- SSE stream contracts (notifications, observability)
- Payments money alerts and their tests
- Critical step-up for money-moving actions
- Payment events: outbox domain events, webhooks, REST contract
- Webhook delivery, retry and auto-disable flow
- Zammad hand-over and erasure sweeps with their alerts
- User erasure event and webhook flow

## Index Metadata
- Provider: `ollama`
- Model: `qwen3.8:27b`
- Index revision: `6f1d3c08e07b42c6675e6dca4c7847790566985cd386f0d2ced7d2e02bfa4548`
- Indexed chunks: `23773`
- Memory entries: `0`

## Query
- Semantic query: `2brain query <repo-path> "your question" --top-k 5`
- Structure (how things connect, JSON): `2brain structure <repo-path> overview`, `find <words>`, `show <file-or-symbol>`, `path <from> <to>`
- Add durable memory: `2brain remember <repo-path> "fact/decision/runbook" --kind fact`

