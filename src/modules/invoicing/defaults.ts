/**
 * @module
 * The starting invoicing settings of each country: `defaults.countries.yaml`, parsed and checked
 * once. Read by `invoicing:bootstrap`, and by tests that compare the stored entry with it.
 *
 * @see docs/modules/invoicing.md#settings
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';

/** One country's starting entry. */
const countryDefaultsSchema = z.strictObject({
    pdfTitle: z.string().min(1).max(200),
    pdfNotice: z.string().max(1000).optional(),
    consumerInvoicePolicy: z.enum(['always', 'on_request', 'never']),
    askedIds: z.array(z.enum(['tax_code', 'vat_number', 'network_address'])),
    stopMark: z.string().regex(/^\d+(\.\d+)?$/)
});

/** One country's starting settings entry. */
export type InvoicingCountryDefaults = z.infer<typeof countryDefaultsSchema>;

/** Every country the file starts, by ISO 3166 alpha-2 code. */
const defaults = z
    .record(z.string().regex(/^[A-Z]{2}$/), countryDefaultsSchema)
    .parse(parse(readFileSync(path.join(__dirname, 'defaults.countries.yaml'), 'utf8')));

/**
 * The starting settings of a country.
 * @param country - ISO 3166 alpha-2 code, e.g. `IT`
 * @returns its entry, or `undefined` for a country the file does not start
 */
export const invoicingDefaultsFor = (country: string): InvoicingCountryDefaults | undefined =>
    Object.hasOwn(defaults, country) ? defaults[country] : undefined;
