/**
 * @module
 * The schema of `shared/rules/vat.yaml`: the tax classes a product may carry, the VAT
 * categories a country may allow, the EU member states and the EU-wide digital-sales threshold.
 *
 * Relative imports only: see `src/infrastructure/config/shared-rules/load.ts`.
 */

import { z } from 'zod';

/** A name written into a contract enum: lower-case words joined by underscores. */
const classNameSchema = z.string().regex(/^[a-z]+(_[a-z]+)*$/);

/** Shape of `shared/rules/vat.yaml`. */
export const vatSchema = z.strictObject({
    vat: z
        .strictObject({
            /** The classes whose rate is a dated entry. */
            ratedClasses: z.array(classNameSchema).min(1),
            /** The class that is always 0 and takes no entry. */
            zeroClass: classNameSchema,
            /** EN 16931 VAT category codes. */
            categories: z.array(z.string().regex(/^[A-Z]$/)).min(1),
            /** ISO-3166 codes of the EU member states. */
            euMembers: z.array(z.string().regex(/^[A-Z]{2}$/)).min(1),
            /** The EU-wide threshold for cross-border digital sales to consumers, in euro cents. */
            euThresholdMinor: z.number().int().positive()
        })
        .refine(
            ({ ratedClasses, zeroClass, categories, euMembers }) =>
                new Set([...ratedClasses, zeroClass]).size === ratedClasses.length + 1 &&
                new Set(categories).size === categories.length &&
                new Set(euMembers).size === euMembers.length,
            // eslint-disable-next-line @typescript-eslint/no-deprecated -- zod 4 still takes `message`; moving every refine to `error` is its own sweep
            { message: 'a class, a category or a member state is listed twice' }
        )
});
