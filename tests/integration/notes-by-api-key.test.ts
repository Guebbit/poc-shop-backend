/**
 * @module
 * A real `sk_...` key over the real chain writes notes as its owner, and only as its owner.
 *
 * The notes are the caller's own rows, so the rule's `$caller.id` condition has to resolve for a
 * key as it does for a session. Notes is standalone (`dependsOn: []`), so the key comes from
 * `@tests/credentials`, which mints through the real `api-keys` service, and the flow is the
 * system's. The per-key creation budget is `notes/tests/integration/rate-limit-429.test.ts`.
 *
 * @see docs/understand/security-m2m.md#machine-to-machine-credentials
 */

import { Types } from 'mongoose';
import { api } from '@tests/http';
import { setupTestDb } from '@tests/setup-test-db';
import { credentialHolding, credentialOf } from '@tests/credentials';
import { createNote, fieldOf } from '@modules/notes/tests/factories';

setupTestDb();

/** The `Authorization` header of a key. */
const bearerOf = (secret: string): string => `Bearer ${secret}`;

/** The account behind a key: the id its caller carries, which the own-rows rules narrow on. */
const ownerOf = async (secret: string): Promise<string> => {
    const resolved = await credentialOf(secret);
    if (!resolved?.caller.id) throw new Error('the minted key did not resolve');
    return resolved.caller.id;
};

describe('a key holding a note rule', () => {
    it("creates a note stored under its owner's id", async () => {
        const secret = await credentialHolding(['create:Note']);
        const owner = await ownerOf(secret);

        const response = await api()
            .post('/notes')
            .set('Authorization', bearerOf(secret))
            .send({ title: 'By key', body: 'Written by an integration' });

        expect(response.status).toBe(201);
        expect(String(await fieldOf(String(response.body.id), 'userId'))).toBe(owner);
    });

    it("edits its owner's note, and gets 404 on another account's", async () => {
        const secret = await credentialHolding(['update:Note']);
        const owner = await ownerOf(secret);
        const other = new Types.ObjectId().toHexString();
        const own = await createNote({ userId: owner, title: 'Mine' });
        const foreign = await createNote({ userId: other, title: 'Theirs' });

        const edited = await api()
            .patch(`/notes/${String(own._id)}`)
            .set('Authorization', bearerOf(secret))
            .send({ title: 'Mine, edited' });
        const refused = await api()
            .patch(`/notes/${String(foreign._id)}`)
            .set('Authorization', bearerOf(secret))
            .send({ title: 'Taken over' });

        expect(edited.status).toBe(200);
        expect(await fieldOf(String(own._id), 'title')).toBe('Mine, edited');
        expect(refused.status).toBe(404);
        expect(await fieldOf(String(foreign._id), 'title')).toBe('Theirs');
    });

    it('is refused with 403 when it does not hold the rule', async () => {
        const secret = await credentialHolding(['read:Note']);

        const response = await api()
            .post('/notes')
            .set('Authorization', bearerOf(secret))
            .send({ title: 'No rule', body: 'Nope' });

        expect(response.status).toBe(403);
    });
});
