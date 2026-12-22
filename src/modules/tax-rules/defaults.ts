/**
 * @module
 * The starting values of each country: `defaults.countries.yaml`, parsed and checked once. Read by
 * `tax-rules:bootstrap`, and by tests that need a rate without a database.
 *
 * @see docs/modules/tax-rules.md#starting-values
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { vatRules } from './vat.generated';

/** A day, `YYYY-MM-DD`. The YAML parser reads an unquoted one as a date, so both spellings pass. */
const daySchema = z.union([
    z.iso.date(),
    z.date().transform((date) => date.toISOString().slice(0, 10))
]);

/** Money text at the shop currency's places. */
const amountSchema = z.string().regex(/^\d+(\.\d+)?$/);

/** One country's starting entries, one list per kind. */
const countryDefaultsSchema = z.strictObject({
    rates: z.array(
        z.strictObject({
            taxClass: z.enum(vatRules.ratedClasses),
            rate: z.number().min(0).lt(1),
            validFrom: daySchema
        })
    ),
    exemptionReasons: z.array(
        z.strictObject({
            key: z.string().regex(/^[\d_a-z]+$/),
            vatex: z.string().optional(),
            text: z.string().min(1),
            naturaCode: z.string().min(1),
            legalReference: z.string().min(1),
            validFrom: daySchema
        })
    ),
    countrySettings: z.array(
        z.strictObject({
            allowedCategories: z.array(z.enum(vatRules.categories)).min(1),
            stamp: z
                .strictObject({
                    threshold: amountSchema,
                    amount: amountSchema,
                    naturaCodes: z.array(z.string().min(1)).min(1)
                })
                .optional(),
            goodwillVatWindow: z.strictObject({ months: z.number().int().min(1) }).optional(),
            validFrom: daySchema
        })
    )
});

/** One country's starting entries. */
export type CountryDefaults = z.infer<typeof countryDefaultsSchema>;

/** Every country the file starts, by ISO 3166 alpha-2 code. */
const defaults = z
    .record(z.string().regex(/^[A-Z]{2}$/), countryDefaultsSchema)
    .parse(parse(readFileSync(path.join(__dirname, 'defaults.countries.yaml'), 'utf8')));

/**
 * The starting entries of a country.
 * @param country - ISO 3166 alpha-2 code, e.g. `IT`
 * @returns its entries, or `undefined` for a country the file does not start
 */
export const defaultsFor = (country: string): CountryDefaults | undefined =>
    Object.hasOwn(defaults, country) ? defaults[country] : undefined;
