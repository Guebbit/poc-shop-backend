/**
 * @module
 * The schema of `shared/rules/vat.yaml`: the tax classes a product may carry and the VAT
 * categories a country may allow.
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
            categories: z.array(z.string().regex(/^[A-Z]$/)).min(1)
        })
        .refine(
            ({ ratedClasses, zeroClass, categories }) =>
                new Set([...ratedClasses, zeroClass]).size === ratedClasses.length + 1 &&
                new Set(categories).size === categories.length,
            // eslint-disable-next-line @typescript-eslint/no-deprecated -- zod 4 still takes `message`; moving every refine to `error` is its own sweep
            { message: 'a class or a category is listed twice' }
        )
});
