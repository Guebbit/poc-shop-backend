/**
 * @module
 * `GET /products/tax-options` — what a product form needs to pick a class and, for a class at 0 %,
 * why: today's rate per class, the categories the country allows, the reasons in force. Read by an
 * editor, who cannot read the tax rules themselves; never a future entry, never the stamp rule.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, authenticateAsRole } from '@tests/http';
import { startOfShopDay } from '@modules/shop';
import {
    addRate,
    dayFromToday,
    seedStartingRates,
    seedStartingRules,
    startingRate
} from '@modules/tax-rules/tests/factories';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedStartingRules);

describe('GET /products/tax-options', () => {
    it('gives an editor today’s rate per class, the allowed categories and the reasons with their codes', async () => {
        const { bearer } = await authenticateAsRole('editor');

        const response = await api().get('/products/tax-options').set('Authorization', bearer);

        expect(response.status).toBe(200);
        expect(response.body.taxClasses).toContainEqual({
            taxClass: 'standard',
            rate: startingRate('standard')
        });
        expect(response.body.taxClasses).toContainEqual({ taxClass: 'zero', rate: 0 });
        expect(response.body.categories).toEqual(['E']);
        expect(response.body.exemptionReasons).toContainEqual(
            expect.objectContaining({
                key: 'art_10',
                naturaCode: 'N4',
                legalReference: 'art. 10 DPR 633/72'
            })
        );
    });

    it('leaves out a rate that starts in the future, and the stamp rule', async () => {
        await addRate({
            taxClass: 'standard',
            rate: 0.3,
            validFrom: startOfShopDay(dayFromToday(30))
        });
        const { bearer } = await authenticateAsRole('editor');

        const response = await api().get('/products/tax-options').set('Authorization', bearer);

        expect(response.body.taxClasses).toContainEqual({
            taxClass: 'standard',
            rate: startingRate('standard')
        });
        expect(JSON.stringify(response.body)).not.toContain('stamp');
    });

    it('is closed to a buyer', async () => {
        const { bearer } = await authenticateAs('user');

        const response = await api().get('/products/tax-options').set('Authorization', bearer);

        expect(response.status).toBe(403);
    });
});
