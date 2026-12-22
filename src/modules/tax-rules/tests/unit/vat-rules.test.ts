/**
 * @module
 * `shared/rules/vat.yaml`: the tax classes and VAT categories the contract spells out in three
 * places (a product's `TaxClass`, the rates' `RatedTaxClass`, the settings' `VatCategory`). The
 * contract cannot read the YAML, so this test holds each enum equal to it, and the schema refuses
 * a file that lists a name twice or carries a key it does not know.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { loadSharedRules } from '../../../../infrastructure/config/shared-rules/load';
import { vatSchema } from '../../../../infrastructure/config/shared-rules/vat';
import { vatRules } from '../../vat.generated';

/**
 * The enum a module's contract fragment declares for a schema.
 * @param fragment - the module folder under `src/modules`
 * @param schema - the schema's name
 * @returns its `enum` values
 */
const enumOf = (fragment: string, schema: string): unknown => {
    const document = parse(
        readFileSync(path.join(__dirname, '../../..', fragment, 'openapi.yaml'), 'utf8')
    ) as { components: { schemas: Record<string, { enum: unknown }> } };
    return document.components.schemas[schema].enum;
};

describe('shared/rules/vat.yaml', () => {
    it('passes its schema, and the generated file carries what it says', () => {
        const loaded = loadSharedRules('vat', vatSchema).vat;

        expect(vatRules.ratedClasses).toEqual(loaded.ratedClasses);
        expect(vatRules.zeroClass).toBe(loaded.zeroClass);
        expect(vatRules.categories).toEqual(loaded.categories);
        expect(vatRules.euMembers).toEqual(loaded.euMembers);
        expect(vatRules.euThresholdMinor).toBe(loaded.euThresholdMinor);
    });

    it('is the list a product’s TaxClass spells out in the contract', () => {
        expect(enumOf('products', 'TaxClass')).toEqual([
            ...vatRules.ratedClasses,
            vatRules.zeroClass
        ]);
    });

    it('is the list the rates’ RatedTaxClass and the settings’ VatCategory spell out', () => {
        expect(enumOf('tax-rules', 'RatedTaxClass')).toEqual(vatRules.ratedClasses);
        expect(enumOf('tax-rules', 'VatCategory')).toEqual(vatRules.categories);
    });
});

describe('the vat schema', () => {
    /** A file that is right, for a case to break one thing in. */
    const valid = {
        vat: {
            ratedClasses: ['standard', 'reduced'],
            zeroClass: 'zero',
            categories: ['S', 'Z'],
            euMembers: ['IT', 'DE'],
            euThresholdMinor: 1_000_000
        }
    };

    it('accepts a right file', () => {
        expect(vatSchema.safeParse(valid).success).toBe(true);
    });

    it.each([
        ['a class listed twice', { ...valid.vat, ratedClasses: ['standard', 'standard'] }],
        ['the zero class also rated', { ...valid.vat, ratedClasses: ['standard', 'zero'] }],
        ['a category listed twice', { ...valid.vat, categories: ['S', 'S'] }],
        ['a member state listed twice', { ...valid.vat, euMembers: ['IT', 'IT'] }],
        ['a threshold that is not a whole positive number', { ...valid.vat, euThresholdMinor: 0 }],
        ['a class name that is not a contract word', { ...valid.vat, ratedClasses: ['Standard'] }],
        ['a key it does not know', { ...valid.vat, extra: true }]
    ])('refuses %s', (_name, vat) => {
        expect(vatSchema.safeParse({ vat }).success).toBe(false);
    });
});
