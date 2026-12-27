/**
 * @module
 * Contract tests for the reviews the shop opens, read back through /tasks. `TaskReview` is one
 * variant per reason with strict figures, so each opener's real output is stored and the answers
 * are judged against the schema.
 */

import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { taskService } from '@modules/tasks';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { TaskReason } from '@types';
import type { TaskOutcome } from '@types';
import {
    accountReviewOpening,
    amountMismatchOpening,
    canceledWithoutRefundOpening,
    consentDueOpening,
    creditNoteShortOpening,
    creditedTwiceOpening,
    digitalCountryUnverifiedOpening,
    digitalNearPauseOpening,
    digitalPausedOpening,
    disputeAwaitingBankOpening,
    disputeNeedsProofOpening,
    einvoiceRejectedOpening,
    invoiceReissueReviewOpening,
    lineCategoryBlockedOpening,
    paidWithoutHoldOpening,
    refundOwedAfterDisputeOpening,
    refundOwedOpening,
    refundRefusedOpening,
    refundUnrecordedOpening,
    returnRefundShortOpening,
    stampOutsideSdiOpening,
    taxCategoryReviewOpening,
    taxRateMissingOpening,
    type ShopOpening
} from '../../domain';

setupTestDb();

/** The instant the openings are built at. */
const NOW = new Date('2030-05-01T10:00:00Z');

/** An account id, well-formed so it can be stored as the review's subject. */
const USER = '65dc8a99604c307b702b5ccc';

/** Every shop opener once, with every optional figure given. */
const openings = (): ShopOpening[] => {
    const dispute = { paymentId: 'p1', disputeId: 'dp1', orderId: 'o1' };
    const consent = consentDueOpening(
        {
            fulfillmentOrderId: 'fo1',
            orderId: 'o1',
            agreedAt: NOW.toISOString(),
            promisedAt: NOW.toISOString(),
            shipCountry: 'US'
        },
        'IT',
        'Europe/Rome'
    );

    return [
        refundOwedOpening(
            { refundId: 'r1', orderId: 'o1', amount: '30.00', currency: 'EUR' },
            NOW,
            { rule: 'withdrawal', day: '2030-05-15' }
        ),
        refundRefusedOpening({ refundId: 'r2', orderId: 'o1', failureReason: 'declined' }, NOW, {
            rule: 'withdrawal',
            day: '2030-05-15'
        }),
        refundOwedAfterDisputeOpening(
            {
                refundId: 'r3',
                orderId: 'o1',
                amount: '30.00',
                currency: 'EUR',
                reversed: true,
                bankKept: false,
                otherCurrency: 'USD',
                markedReturned: true,
                followsFlip: true
            },
            NOW
        ),
        amountMismatchOpening(
            {
                paymentId: 'p1',
                orderId: 'o1',
                fields: ['amount'],
                expected: { amount: '50.00', currency: 'EUR' },
                received: { amount: '45.00', currency: 'EUR', paymentId: 'pi_other' }
            },
            NOW
        ),
        refundUnrecordedOpening(
            {
                paymentId: 'p2',
                orderId: 'o1',
                refundRef: 're_1',
                amount: '30.00',
                currency: 'EUR',
                reason: 'other_currency'
            },
            NOW
        ),
        returnRefundShortOpening(
            {
                returnId: 'rt1',
                orderId: 'o1',
                asked: '100.00',
                opened: '0.00',
                currency: 'EUR',
                cause: 'no_payment'
            },
            NOW
        ),
        disputeNeedsProofOpening(
            {
                ...dispute,
                kind: 'chargeback',
                reason: 'fraudulent',
                evidenceDueBy: NOW.toISOString()
            },
            NOW
        ),
        disputeAwaitingBankOpening(dispute, NOW),
        paidWithoutHoldOpening('o1', NOW),
        taxRateMissingOpening('books', NOW),
        ...(consent ? [consent] : []),
        accountReviewOpening(USER, NOW),
        creditNoteShortOpening(
            {
                orderId: 'o1',
                paymentId: 'p3',
                asked: '40.00',
                credited: '30.00',
                uncovered: '10.00',
                currency: 'EUR',
                overRefunded: false,
                byHandNotes: [{ number: '2030/000002', total: '30.00', reversible: false }]
            },
            NOW
        ),
        creditedTwiceOpening(
            {
                orderId: 'o1',
                currency: 'EUR',
                notes: [
                    {
                        number: '2030/000002',
                        issuedAt: '2030-05-01T10:00:00.000Z',
                        total: '15.00',
                        byHand: true,
                        reversible: true
                    }
                ],
                units: [{ title: 'Book', credited: 2, back: 1 }]
            },
            NOW
        ),
        canceledWithoutRefundOpening('o2', NOW),
        einvoiceRejectedOpening(
            {
                orderId: 'o1',
                documentId: 'd1',
                number: '2030/000001',
                rejection: 'refused_by_buyer',
                reason: 'wrong buyer'
            },
            NOW
        ),
        digitalPausedOpening({ year: 2030, reason: 'last_year_over_threshold' }, NOW),
        digitalNearPauseOpening(
            { year: 2030, count: '9100.00', stopMark: '10000.00', currency: 'EUR' },
            NOW
        ),
        digitalCountryUnverifiedOpening('o1', NOW),
        invoiceReissueReviewOpening(
            {
                orderId: 'o1',
                number: '2030/000002',
                adjustments: [{ category: 'S', rate: 0.22, amount: '5.00' }],
                currency: 'EUR'
            },
            NOW
        ),
        taxCategoryReviewOpening(
            {
                orderId: 'o1',
                paidOn: '2030-05-01',
                lines: [{ productId: 'pr1', taxClass: 'books', zeroSince: '2030-04-01' }]
            },
            NOW
        ),
        stampOutsideSdiOpening(
            { orderId: 'o1', number: '2030/000003', documentKind: 'debit_note' },
            NOW
        ),
        lineCategoryBlockedOpening(
            {
                orderId: 'o1',
                invoiceNumber: '2030/000001',
                productId: 'pr1',
                title: 'Lamp',
                category: 'Z',
                rate: 0.22,
                currency: 'EUR',
                notes: [{ number: 'CN-1', amount: '12.00', total: '20.00', reversible: true }],
                adjustment: '-20.00'
            },
            NOW
        )
    ];
};

/** Stores one review per shop reason, as the services open them. */
const openAll = () =>
    Promise.all(
        openings().map((opening, index) =>
            taskService.openSystemTask(opening, { eventId: `event-${String(index)}` })
        )
    );

describe('GET /tasks — the shop reviews', () => {
    it('answers one of every reason within the contract, in the list and one by one', async () => {
        const { bearer } = await authenticateAs('admin');
        await openAll();

        const list = await api().get('/tasks?pageSize=100').set('Authorization', bearer);
        const stored = await findAllTasks();
        for (const task of stored)
            await api()
                .get(`/tasks/${String(task._id)}`)
                .set('Authorization', bearer)
                .expect(200);

        expect(list.status).toBe(200);
        expect(
            list.body.items
                .map((item: { review: { reason: string } }) => item.review.reason)
                .toSorted()
        ).toEqual(
            Object.values(TaskReason)
                .filter((reason) => reason !== TaskReason.export_failed)
                .toSorted()
        );
    });

    it('answers a double credit with an uncovered amount and no units, and a short one with no note by hand', async () => {
        const { bearer } = await authenticateAs('admin');
        await taskService.openSystemTask(
            creditedTwiceOpening(
                {
                    orderId: 'o1',
                    currency: 'EUR',
                    notes: [],
                    units: [],
                    uncovered: '40.00'
                },
                NOW
            ),
            { eventId: 'uncovered' }
        );
        await taskService.openSystemTask(
            creditNoteShortOpening(
                {
                    orderId: 'o2',
                    paymentId: 'p4',
                    asked: '40.00',
                    credited: '30.00',
                    uncovered: '10.00',
                    currency: 'EUR',
                    overRefunded: false,
                    byHandNotes: []
                },
                NOW
            ),
            { eventId: 'no-hand-notes' }
        );

        const stored = await findAllTasks();
        for (const task of stored)
            await api()
                .get(`/tasks/${String(task._id)}`)
                .set('Authorization', bearer)
                .expect(200);
        expect(stored).toHaveLength(2);
    });

    it('keeps a figure object with nothing in it: a success that reported no figure', async () => {
        const { bearer } = await authenticateAs('admin');
        await taskService.openSystemTask(
            amountMismatchOpening(
                {
                    paymentId: 'p9',
                    orderId: 'o9',
                    fields: ['amount', 'currency', 'paymentId', 'chargedAt'],
                    expected: { amount: '50.00', currency: 'EUR' },
                    received: {}
                },
                NOW
            ),
            { eventId: 'nothing-reported' }
        );
        const [stored] = await findAllTasks();

        const response = await api()
            .get(`/tasks/${String(stored._id)}`)
            .set('Authorization', bearer);

        expect(response.status).toBe(200);
        expect(response.body.review.params.received).toEqual({});
    });

    it('answers every outcome the shop closes a review with, within the contract', async () => {
        const { bearer } = await authenticateAs('admin');
        await openAll();
        const outcomes: [TaskReason, TaskOutcome][] = [
            [TaskReason.dispute_needs_proof, { code: 'proof_sent' }],
            [
                TaskReason.dispute_awaiting_bank,
                {
                    code: 'dispute_ended',
                    status: 'lost',
                    disputeCurrency: 'USD',
                    paymentCurrency: 'EUR'
                }
            ]
        ];
        for (const [reason, outcome] of outcomes)
            await taskService.clearSystemTasks([reason], { type: 'dispute', id: 'dp1' }, outcome);

        const response = await api().get('/tasks?status=resolved').set('Authorization', bearer);

        expect(response.status).toBe(200);
        expect(
            response.body.items
                .map((item: { outcome: { code: string } }) => item.outcome.code)
                .toSorted()
        ).toEqual(['dispute_ended', 'proof_sent']);
    });
});
