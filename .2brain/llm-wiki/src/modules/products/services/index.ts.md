---
source: src/modules/products/services/index.ts
source_sha256: ab446fbb537066587a825cbd8580da10f0a44169029c44b4aef5b1c10360edfa
context_sha256: 30206741c2194cfb5009e44d89521f7626b22867226366216ba3e261d3b37bf9
generated_at: 2026-12-14T13:53:04.310524+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/index.ts

## Purpose
Barrel for the products module's service layer. It assembles the per-flow service files (`search`, `read`, `translated-write`, `remove`, `lookups`) into a single `productService` object. Controllers and sibling modules call this object and nothing else in the service layer.

## Key elements
- **`productService`** is the only export. It is a plain object that re-exports functions from the flow files, grouped as follows:
  - **Search and read:** `callerScope`, `search`, `searchForCaller`, `facets`, `getById`, `getByIdForCaller`.
  - **Writes:** `create`, `updateById` and `clearOmittedLocales` come from `translated-write`. They write a product together with its translation rows.
  - **Delete and restore:** `removeById` and `restoreById`.
  - **Presenter:** `presentForCaller`. The barrel does not publish presenter functions, so siblings reach this helper through the service.
  - **Lookups for sibling modules:** `findByIdRaw`, `findByIdRawScoped`, `isLive`, `findPublicById`, `findManyByIds`, `countPublic`, `listPublicPage`, `countListed`, `titlesOf`, `titlesById`.
  - **Validation schemas:** `zodProductCreateSchema`, `zodProductReplaceSchema` and `zodProductUpdateSchema`, re-exported from `../model`. The update controller's factory uses them to validate PUT/PATCH bodies.

## Relationships
- It imports from `../model` for the Zod schemas and from the sibling files `./search`, `./read`, `./translated-write`, `./remove` and `./lookups`.
- The listed graph neighbors are in the cart module: `module.ts`, the services `items`, `merge`, `shelf` and `view`, and many contract and integration tests. They are tied to this file through the dependency graph. The file's content does not show which `productService` members cart uses. The doc comment says sibling modules read and cache product data through the lookup members.
- The cart tests cover checkout totals, line availability, preorder, merge, and product removal and restoration. They are likely to exercise the product lookup, remove and restore members. This is inferred from the test names, not visible in this file.

## Notes
- `create` and `updateById` write translations together with the product. The doc comment says this means no door can leave a translation row stamped with text the product no longer has.
- Controllers may not reach `./model` directly. The schemas are re-exported here for that reason.
- To add a new service capability, put it in the matching flow file and register it here. The file's convention is one file per flow.
