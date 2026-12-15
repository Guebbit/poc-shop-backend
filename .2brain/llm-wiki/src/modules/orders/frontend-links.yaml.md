---
source: src/modules/orders/frontend-links.yaml
source_sha256: d55f826df816ec04164e436682a88e18ab6d279baccb301e5bd48a209e8c8f73
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:20:51.209082+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/frontend-links.yaml

## Purpose
A small YAML config that maps named frontend link targets for the orders module to URL path templates. It centralizes route strings so they aren't hard-coded elsewhere.

## Key elements
- `links.order`: `orders/{id}`, the path template for a single order, with `{id}` as a placeholder for the order identifier.
- `links.contact`: `contact?category=account`, a contact-page path with the `category` query parameter pre-filled as `account`. A comment in the file says it is for an account question, as the way to ask a person about a purchase hold (GDPR Art. 22(3)).

## Relationships
No graph neighbors. The file shows no imports or references, and nothing in the content shows how it is consumed.

## Notes
- Paths are relative, with no leading slash or host.
- The `{id}` placeholder must be substituted by whatever reads this file. The file itself does not do this.
- The `contact` link's comment ties it to a GDPR Art. 22(3) use case: letting a user reach a person about a purchase hold.
