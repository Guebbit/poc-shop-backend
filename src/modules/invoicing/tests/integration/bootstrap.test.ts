/**
 * @module
 * `invoicing:bootstrap` — the shop country's starting settings entry, written once into an empty
 * store, compared with the defaults file and never with a literal; a second run, or a store that
 * already has an entry, gets nothing added.
 */
import { setupTestDb } from '@tests/setup-test-db';
import { api } from '@tests/http';
import { shopCountry } from '@modules/shop';
import { invoicingDefaultsFor } from '../../defaults';
import { invoicingSettingModel } from '../../model';
import { invoicingSettingRepository } from '../../repository';
import { bootstrapSettings } from '../../services/settings';
import { seedInvoicingSetting } from '../factories';

setupTestDb();

describe('bootstrapSettings', () => {
    it('writes the country’s defaults entry into an empty store, and the guest read then answers its policy', async () => {
        const defaults = invoicingDefaultsFor(shopCountry());
        if (!defaults) throw new Error('the shop country has no defaults entry');

        const result = await bootstrapSettings(shopCountry());

        expect(result).toEqual({ known: true, written: 1 });
        const [stored] = await invoicingSettingModel.find().lean();
        expect(stored).toMatchObject({
            consumerInvoicePolicy: defaults.consumerInvoicePolicy,
            askedIds: defaults.askedIds,
            stopMark: defaults.stopMark,
            createdBy: 'system'
        });
        const current = await api().get('/invoicing/settings/current');
        expect(current.body.consumerInvoicePolicy).toBe(defaults.consumerInvoicePolicy);
    });

    it('adds nothing on a second run', async () => {
        await bootstrapSettings(shopCountry());

        const again = await bootstrapSettings(shopCountry());

        expect(again).toEqual({ known: true, written: 0 });
        expect(await invoicingSettingModel.find().lean()).toHaveLength(1);
    });

    it('leaves a store that has an entry alone', async () => {
        await seedInvoicingSetting({ stopMark: '123.00' });

        const result = await bootstrapSettings(shopCountry());

        expect(result.written).toBe(0);
        expect(await invoicingSettingModel.find().lean()).toHaveLength(1);
    });

    it('writes nothing for a country the file does not start', async () => {
        expect(await bootstrapSettings('ZZ')).toEqual({ known: false, written: 0 });
        expect(await invoicingSettingRepository.isEmpty()).toBe(true);
    });
});
