/**
 * @module
 * The address of a product page, read per call rather than captured at import — the pattern
 * `inventory/config.ts` sets. The VAT rates are not configuration: they are dated entries in
 * `tax-rules`.
 */

import { defineConfig } from '@infrastructure/config/define';
import { text } from '@infrastructure/config/fields';
import { linkTemplate, ownLinkRows } from '@infrastructure/http/frontend-link';

/** The link row this module owns, from its `frontend-links.yaml`. */
const LINKS = ownLinkRows('links', { product: linkTemplate });

/** The product page link template. */
export const productsConfig = defineConfig({
    name: 'products',
    shape: {
        /** `{id}` is replaced by the product's id, like every `NODE_FRONTEND_LINK_*` template. */
        NODE_FRONTEND_LINK_PRODUCT: text({ default: LINKS.product })
    }
});

/**
 * The path of a product's page on the paired frontend, under the language segment: the
 * `NODE_FRONTEND_LINK_PRODUCT` template with the id filled in and URL-encoded. The sitemap and the
 * back-in-stock mail both point at it, so one setting moves both.
 * @returns the path, e.g. `products/65f0`
 */
export const productPagePath = (id: string): string =>
    // A function replacer, so a `$&` in an id is text, not a replacement pattern.
    productsConfig().NODE_FRONTEND_LINK_PRODUCT.replaceAll('{id}', () => encodeURIComponent(id));
