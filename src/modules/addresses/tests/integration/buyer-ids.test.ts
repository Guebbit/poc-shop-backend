/**
 * @module
 * The buyer's IDs on an address book entry (tax code, VAT number, network address): stored encrypted
 * with the rest of the entry, answered in plain to their owner, cleared by an explicit `null`, and
 * left alone by an update that does not name them.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { createUser } from '@modules/users/tests/factories';
import { asSuccess } from '@tests/response';
import { addressService } from '../../service';
import { addressBookModel } from '../../model';
import { HOME } from './fixtures';

setupTestDb();

/** The three buyer IDs an entry may carry. */
const IDS = {
    taxCode: 'RSSMRA80A01H501U',
    vatNumber: 'IT01234567890',
    networkAddress: { kind: 'pec', value: 'rossi@pec.example.it' }
} as const;

describe('an address entry with the buyer’s IDs', () => {
    it('answers them in plain to its owner and keeps none of them in plain at rest', async () => {
        const user = await createUser();

        const created = await addressService.create(user.id, { ...HOME, ...IDS });

        expect(asSuccess(created).data).toMatchObject(IDS);
        const stored = JSON.stringify(await addressBookModel.findOne({ userId: user.id }).lean());
        expect(stored).not.toContain(IDS.taxCode);
        expect(stored).not.toContain(IDS.vatNumber);
        expect(stored).not.toContain(IDS.networkAddress.value);
    });

    it('keeps the IDs through an update that does not name them, and clears one with null', async () => {
        const user = await createUser();
        const { id } = asSuccess(await addressService.create(user.id, { ...HOME, ...IDS })).data;

        const renamed = await addressService.update(user.id, id, { label: 'work' });
        const cleared = await addressService.update(user.id, id, { vatNumber: null });

        expect(asSuccess(renamed).data).toMatchObject(IDS);
        expect(asSuccess(cleared).data.vatNumber).toBeUndefined();
        expect(asSuccess(cleared).data).toMatchObject({
            taxCode: IDS.taxCode,
            networkAddress: IDS.networkAddress
        });
    });

    it('asks nothing of an entry made without them', async () => {
        const user = await createUser();

        const created = await addressService.create(user.id, HOME);

        expect(asSuccess(created).data).not.toHaveProperty('taxCode');
    });
});
