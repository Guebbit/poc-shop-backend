/**
 * @module
 * Resolving a catalogue product into the order line snapshot an order freezes. Lives in
 * `services/`, not `../domain`: the domain tier touches no infrastructure, and this reaches
 * `@infrastructure/i18n` and `@kernel/translation` on purpose.
 */

import type { Types } from 'mongoose';
import type { OrderVatCategory } from '@types';
import { localeCandidatesFor, runWithLocale } from '@infrastructure/i18n';
import { resolveTranslations } from '@kernel/translation';
import { isPreorder, resolveTaxRate, type ProductSnapshot } from '@modules/products';
import { taxRulesService, type CountryRules } from '@modules/tax-rules';
import type { FrozenOrderLineProduct, OrderDocumentItem } from '../model';

/**
 * Resolves each product's translatable fields (`title`/`description`) into `locale`, ready to
 * freeze into an order line snapshot.
 *
 * Plain objects: not hydrated documents. `{ ...plain, ...fields }` below only overlays the
 *                translated fields correctly on real own properties, which a Mongoose document
 *                does not expose the way a plain object does. `productService.findByIdRaw`'s
 *                `Lean<ProductDocument>` already satisfies this; a caller holding a hydrated
 *                document (e.g. from `populate()`) must call `.toObject()` before calling this —
 *                never `.toJSON()`, which turns `_id` into a string `id` and would make Mongoose
 *                mint a FRESH `_id` when the result is assigned into `orderLineProductSchema`'s
 *                embedded path, silently breaking `orderRepository.search`'s `productId` filter
 *                (`items.product._id`, see `../repository.ts`).
 * Locale bind:   `runWithLocale` binds `locale` explicitly rather than reading the ambient one:
 *                order creation resolves the BUYER's stored or requested locale, which can differ
 *                from whatever the current request negotiated — out-of-band work must bind, not
 *                read ambient context. See `docs/understand/i18n.md`.
 *
 * @param locale - the language to resolve into, already known by the caller
 * @param products - the catalogue rows about to be embedded as order lines, already plain
 * @returns the same products, each with `title`/`description` overlaid in `locale` where a
 *   translation row exists; unchanged otherwise
 */
export const resolveSnapshotProducts = <T extends { _id: Types.ObjectId }>(
    locale: string,
    products: readonly T[]
): Promise<T[]> =>
    runWithLocale(locale, () =>
        resolveTranslations(
            'product',
            products.map((product) => String(product._id)),
            localeCandidatesFor(locale)
        ).then((resolved) =>
            products.map((product) => {
                const fields = resolved.get(String(product._id));
                return fields ? { ...product, ...fields } : product;
            })
        )
    );

/**
 * The exemption reason a line freezes: its key, with the VATEX code, wording, Natura code and legal
 * reference the country gave it today (EN 16931 BR-E-10). Absent for a key the country no longer
 * words, which the product write refuses, so it cannot happen on a saved product.
 *
 * @param key - the reason's key, from the product
 * @param rules - the country's rules today
 */
export const frozenReason = (key: string, rules: CountryRules): Partial<FrozenOrderLineProduct> => {
    const reason = rules.exemptionReasons.find((candidate) => candidate.key === key);
    return reason
        ? {
              vatExemptionReason: reason.key,
              ...(reason.vatex === undefined ? {} : { vatexCode: reason.vatex }),
              exemptionText: reason.text,
              naturaCode: reason.naturaCode,
              legalReference: reason.legalReference
          }
        : {};
};

/**
 * Builds the order lines every writer (admin create, checkout, admin line edit) freezes, from a
 * resolved locale plus the catalogue rows and quantities being bought. Stamping `locale` here,
 * once, is what makes "an order's lines share one locale" a fact of the function signature rather
 * than an assumption three copies of the same map had to keep agreeing on.
 *
 * Each line freezes the rate its class resolves to, the class itself (the payment day re-rates from
 * it), its VAT category and, for a line at 0 %, the exemption reason as the country worded it today.
 *
 * @param locale - the language to resolve every line into, already decided by the caller
 * @param products - the catalogue rows about to be embedded, already plain, same order as `quantities`
 * @param quantities - one quantity per product, same order and length as `products`
 * @returns the frozen order lines, ready to assign to `OrderDocument.items`
 */
export const freezeOrderLines = (
    locale: string,
    products: readonly ProductSnapshot[],
    quantities: readonly number[]
): Promise<OrderDocumentItem[]> =>
    Promise.all([
        resolveSnapshotProducts(locale, products),
        taxRulesService.countryRulesAt(new Date())
    ]).then(([resolvedProducts, rules]) =>
        Promise.all(
            resolvedProducts.map((product, index) => {
                /**
                 * The picture is never frozen — `orderLineProductSchema` has nowhere to put it, and
                 * dropping it here rather than leaving Mongoose's strict mode to ignore it on save
                 * says so in the one place a reader of this function would look.
                 */
                const {
                    imageUrl: _imageUrl,
                    thumbnailUrl: _thumbnailUrl,
                    taxClass,
                    vatCategory,
                    vatExemptionReason,
                    ...frozenProduct
                } = product;
                // Checkout already refused a hidden or off-sale product, so the date alone decides.
                const preorder = isPreorder({ releaseDate: frozenProduct.releaseDate }, new Date());
                return resolveTaxRate(taxClass).then((taxRate) => {
                    // Only a line at 0 % keeps what the product says; a taxed line is `S`.
                    const category: OrderVatCategory = taxRate === 0 ? (vatCategory ?? 'S') : 'S';
                    return {
                        product: {
                            ...frozenProduct,
                            taxRate,
                            taxClass: taxClass ?? 'standard',
                            vatCategory: category,
                            ...(category === 'E' && vatExemptionReason
                                ? frozenReason(vatExemptionReason, rules)
                                : {}),
                            ...(preorder ? { preorder } : {})
                        },
                        quantity: quantities[index],
                        locale
                    };
                });
            })
        )
    );
