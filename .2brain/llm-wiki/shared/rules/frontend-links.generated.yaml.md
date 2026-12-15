---
source: shared/rules/frontend-links.generated.yaml
source_sha256: b5fe85d6ec4235477691550397b1f785e039be561a57cf595812574160d57a8d
context_sha256: 41fedabddd74f8ee357cfd7c22b6e85c4e573d671245d2f5a4cb2a280f4191c4
generated_at: 2026-12-14T10:39:39.582391+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/frontend-links.generated.yaml

## Purpose
A generated registry of the frontend paths the backend embeds in emails, sitemaps and staff notices. It exists so the backend and the paired frontend agree on routes: a path the router lacks would be a 404 in a reader's inbox. The frontend receives this file too (`sync:frontend`), and its tests walk the router against it. The file must not be edited by hand.

## Key elements
- `links` — user-facing paths under `/<locale>/`, used in mail and sitemap links. `{token}` and `{id}` are placeholders the backend fills in. Keys:
  - Token links: `verify`, `reset`, `setup`, `restore`, `emailChange`, `emailUndo`. The token goes in the URL fragment (`#token=`), which browsers never send to a server.
  - Id links: `notePublished` (public page), `order`, `product`.
  - Fixed links: `export`, `terms`, `privacy`, and `contact` (pre-filled with `?category=account`).
  - `setup` is the first password of a staff-created account. It uses the same token and endpoint as a reset, on its own page.
- `staticPages` — public pages with no id: home (`''`), `terms`, `products`, `about`, `faq`, `privacy`, `legal`, `contact`.
- `staffPages` — staff screens that work-notice mails point to:
  - Id-based: `webhookSubscription`, `return`, `order`, `user`, `task`.
  - Plain screens: `inventory`, `salesPayments`, `heldAccounts`.
  - Eleven summary-row keys for the "{n} things need you" digest: `transfersDue`, `preordersLate`, `deliveryHoldsOpen`, `returnsAwaitingGoods`, `returnsProofGoodsLate`, `returnsUndecided`, `lowStock`, `unshipped`, `awaitingTracking`, `undelivered`, `staleRefunds`. Each opens a list pre-filtered with query keys the list's own URL state reads.

## Relationships
- `shared/rules/frontend-links.root.yaml` — source input. It holds the rows that no single module owns.
- `src/modules/account/frontend-links.yaml` — source input. It is one of the per-module `frontend-links.yaml` files, which declare the rows for pages that module owns or reads. The header names every module's file as an input; this one is the account module's.
- `npm run regenerate` merges the root file and all module files into this output.

## Notes
- Edit a source file and regenerate. Direct edits are overwritten.
- Each `links` entry can be overridden by an env var, with names kept per backend. `staffPages` cannot be overridden, because a staff screen is not a deployment's choice.
- The bell and the digest mail share the summary-row paths, so the two cannot drift.
- Some summary rows open a wider list than their count. For example, `unshipped` shows every age.
- `awaitingTracking` and `undelivered` have the same path (`sales/orders?status=shipped`).
- The `links` value is written as a flow-style mapping, and `export`, `terms`, `contact` and `privacy` are unquoted. The generated formatting is what it is, so do not hand-tidy it.
