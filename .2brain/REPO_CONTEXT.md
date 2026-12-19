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
- `setupTestDb()` (507 edges)
- `createUser()` (486 edges)
- `api()` (440 edges)
- `createProduct()` (384 edges)
- `t` (379 edges)
- `catchAs()` (344 edges)
- `generateReject()` (296 edges)
- `successResponse()` (268 edges)
- `asStub()` (262 edges)
- `refused()` (261 edges)

## Cross-cutting flows
- Scheduled workflows reporting red runs through notify-failure
- Compose base plus dev and production overlays
- Logs to Loki rules to Alertmanager routing and Gatus heartbeat
- Trace pipeline from app to Tempo and Prometheus service graph
- Alert rules root, generated bundle and promtool tests
- Session revocation via epoch, causes and rotation
- Export failure to-do open/close flow
- Account events driving API key revocation
- Audit trail write sink and read doors
- Checkout cross-module read-then-write sequence
- Exactly-once stock hold lifecycle
- Lost parcel owed-stock flow across delivery and inventory
- Order cancel flow: doors, lifecycle, refund policy and mails
- Delivery reports fulfilment, orders settles status
- SSE stream pattern shared by notifications and observability
- Payments module documentation set
- Refund lifecycle across payments and returns
- Return deadlines and refund clocks
- Shop-tasks staff attention pipeline (to-dos, notices, digest, badge)
- Task open, remind, overdue and notify flow
- Webhook delivery safety (lease, auto-disable, SSRF, signing)
- Zammad personal-data lifecycle (erase, retention, export, replay)
- Backup, restore and verification pipeline
- Self-hosted observability stack (traces, metrics, logs, UI)
- Backup toolchain (restic, rclone, mongo tools, Garage mirror)
- First production deploy document set
- Zammad helpdesk operations lifecycle
- Deployment target options
- Contract sources to bundles to generated code
- Contract regeneration pipeline (bundle, generate, sync)
- Analytics emit flow (caller context, consent gate, provider)
- Test harness safety rules (warnings, sandbox, no blocking)
- Rule, permission set and role: the three-layer authorization model
- Empty to core to shop fork tiers with merge-forward fixes
- Account self-deletion, erasure ledger and post-restore re-application
- Free-text fields with their own end-date clock and reaper job
- Tier import rules enforced by lint and dependency-cruiser
- Image upload quarantine, digest and writeback flow
- Four-tier downward-only dependency hierarchy
- Redis cache documentation set
- Transactional outbox delivery flow
- Sign-in session and credential flow
- Rate-limit budget family
- Module boundary enforcement
- Write methods documentation set (hub, POST, conditional, refusals)
- Session credential lifecycle defences
- Optimistic locking write pipeline
- Conditional-write defences against races and replays
- Request-bounding controls against denial of service
- SSRF outbound guard flow
- Staff troubleshooting pages under When something goes wrong
- Staff role guides covered by the permission matrix
- Refund failure and reconciliation paths
- App-code workloads sharing the app image, env ConfigMaps, secrets and data claim
- Public traffic path: Gateway, HTTPRoute, allow-gateway policies, media and app Services
- Local kind rig: cluster, Envoy proxy, GatewayClass, overlay
- Seed thumbnails v1 paired with their full-size seed photos
- Seed thumbnails v1 stock photo batch
- Audit skills governed by shared RULES.md
- API standards registry consumed by api-http and api-style
- Compliance registry consumed by backend and frontend audits
- Audit skills governed by shared RULES.md
- Shared conformance cases both backends must answer identically
- Spectral contract lint rulesets
- Root fragment plus module fragments merged into generated shared rules
- account module alerts, tests and domain events
- Log redaction inputs: redaction list, cookie secrets and semantic names
- Two-factor lockout, delivered-code and code-cleaning rules
- Module authorization-roles fragments merged into generated role grants
- Module alert fragments joined into the Prometheus alert bundle
- Order cancel and reservation-expiry event flow
- Module authorization rules and role grants pattern
- Orphaned stock hold detection and alerting
- Payments money alerts and their promtool tests
- Payment events: domain events, webhooks and REST contract
- Shop-tasks notification and task contract extensions
- Webhook delivery, retry and auto-disable flow
- Zammad hand-over and erasure sweeps with their alerts
- Task opened, due-soon and overdue reminder flow

## Index Metadata
- Provider: `claude-code`
- Model: `claude-sonnet-5-5`
- Index revision: `7211d34f6bf96f9c3cdc25c58b79c2350ce110a558499980d8fff937f21b97a9`
- Indexed chunks: `24079`
- Memory entries: `0`

## Query
- Semantic query: `2brain query <repo-path> "your question" --top-k 5`
- Structure (how things connect, JSON): `2brain structure <repo-path> overview`, `find <words>`, `show <file-or-symbol>`, `path <from> <to>`
- Add durable memory: `2brain remember <repo-path> "fact/decision/runbook" --kind fact`

