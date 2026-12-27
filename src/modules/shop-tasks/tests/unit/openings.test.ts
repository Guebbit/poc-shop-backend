/**
 * @module
 * What each shop situation opens — `src/modules/shop-tasks/domain/openings.ts`. Pure: no mocks,
 * no database. One row per reason: its figures, records, working set and due date. The consent
 * reminder is the one with a rule of its own (16 CFR 435.2), so it gets every case, and the rule's
 * reach follows the shop's country.
 */

import { PERMISSION_SETS } from '@kernel/permissions';
import { TaskKind, TaskLinkType, TaskReason } from '@types';
import type { TaskLink, TaskReview } from '@types';
import { openKeyOf } from '@modules/tasks';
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
    refundReversedOpening,
    refundUnrecordedOpening,
    returnRefundShortOpening,
    stampOutsideSdiOpening,
    taxCategoryReviewOpening,
    taxRateMissingOpening,
    type ShopOpening
} from '../../domain/openings';

/** The instant openings are judged at. */
const NOW = new Date('2030-05-01T10:00:00Z');

/** One hour in milliseconds. */
const HOUR_MS = 3_600_000;

/** One day in milliseconds. */
const DAY_MS = 86_400_000;

/** `NOW` plus a number of hours. */
const inHours = (hours: number) => new Date(NOW.getTime() + hours * HOUR_MS);

/** `NOW` plus a number of days. */
const inDays = (days: number) => new Date(NOW.getTime() + days * DAY_MS);

/** A due date the caller supplies: the openers that take one must pass it through. */
const GIVEN = new Date('2030-05-09T00:00:00.000Z');

/** The delivery date the buyer agreed to. */
const AGREED = '2030-06-01T00:00:00.000Z';

/** The agreed date plus the 30 days the law allows. */
const AGREED_PLUS_30 = new Date(new Date(AGREED).getTime() + 30 * DAY_MS);

/** The day the consent review is due: one before that legal date. */
const DAY_BEFORE_AGREED_PLUS_30 = new Date(AGREED_PLUS_30.getTime() - DAY_MS);

/** A delay notice, overridable. */
const delay = (overrides = {}) => ({
    fulfillmentOrderId: 'fo1',
    orderId: 'o1',
    agreedAt: AGREED,
    promisedAt: AGREED,
    shipCountry: 'US',
    ...overrides
});

/** A record link. */
const link = (type: TaskLinkType, id: string): TaskLink => ({ type, id });

/** The order most rows name. */
const ORDER = link(TaskLinkType.order, 'o1');

/** A refund of that order. */
const REFUND = link(TaskLinkType.refund, 'r1');

/** Its payment. */
const PAYMENT = link(TaskLinkType.payment, 'p1');

/** A dispute on that payment. */
const DISPUTE = link(TaskLinkType.dispute, 'dp1');

/** The counted year. */
const YEAR = link(TaskLinkType.year, '2030');

/** The refund a refused or reversed review is about. */
const FAILED = { refundId: 'r1', orderId: 'o1', failureReason: 'declined' } as const;

/** A dispute as the provider reports it, with no evidence date. */
const REPORTED = {
    paymentId: 'p1',
    disputeId: 'dp1',
    orderId: 'o1',
    kind: 'chargeback',
    reason: 'fraudulent'
} as const;

/** What one opener must build. */
interface Expected {
    review: TaskReview;
    links: TaskLink[];
    routeSet: string;
    dueAt: Date;
    subjectId?: string;
    noDueSoon?: true;
}

/** One row per reason the shop opens. */
const ROWS: [TaskReason, ShopOpening | undefined, Expected][] = [
    [
        TaskReason.manual_refund_owed,
        refundOwedOpening(
            { refundId: 'r1', orderId: 'o1', amount: '30.00', currency: 'EUR' },
            GIVEN
        ),
        {
            review: {
                reason: TaskReason.manual_refund_owed,
                params: { amount: '30.00', currency: 'EUR' }
            },
            links: [REFUND, ORDER],
            routeSet: 'PaymentRefunding',
            dueAt: GIVEN
        }
    ],
    [
        TaskReason.refund_refused,
        refundRefusedOpening(FAILED, GIVEN, { rule: 'withdrawal', day: '2030-05-15' }),
        {
            review: {
                reason: TaskReason.refund_refused,
                params: {
                    failureReason: 'declined',
                    legal: { rule: 'withdrawal', day: '2030-05-15' }
                }
            },
            links: [REFUND, ORDER],
            routeSet: 'PaymentRefunding',
            dueAt: GIVEN
        }
    ],
    [
        TaskReason.refund_reversed,
        refundReversedOpening(FAILED, GIVEN),
        {
            review: { reason: TaskReason.refund_reversed, params: { failureReason: 'declined' } },
            links: [REFUND, ORDER],
            routeSet: 'PaymentRefunding',
            dueAt: GIVEN
        }
    ],
    [
        TaskReason.amount_mismatch,
        amountMismatchOpening(
            {
                paymentId: 'p1',
                orderId: 'o1',
                fields: ['amount', 'currency'],
                expected: { amount: '50.00', currency: 'EUR' },
                received: { amount: '45.00', currency: 'USD', paymentId: 'pi_other' }
            },
            GIVEN
        ),
        {
            review: {
                reason: TaskReason.amount_mismatch,
                params: {
                    fields: ['amount', 'currency'],
                    expected: { amount: '50.00', currency: 'EUR' },
                    received: { amount: '45.00', currency: 'USD', paymentId: 'pi_other' }
                }
            },
            links: [PAYMENT, ORDER],
            routeSet: 'AuditDisplay',
            dueAt: GIVEN
        }
    ],
    [
        TaskReason.refund_unrecorded,
        refundUnrecordedOpening(
            {
                paymentId: 'p1',
                orderId: 'o1',
                refundRef: 're_1',
                amount: '30.00',
                currency: 'EUR',
                reason: 'lost_race'
            },
            GIVEN
        ),
        {
            review: {
                reason: TaskReason.refund_unrecorded,
                params: { refundRef: 're_1', amount: '30.00', currency: 'EUR', cause: 'lost_race' }
            },
            links: [PAYMENT, ORDER],
            routeSet: 'PaymentRefunding',
            dueAt: GIVEN
        }
    ],
    [
        TaskReason.return_refund_short,
        returnRefundShortOpening(
            {
                returnId: 'rt1',
                orderId: 'o1',
                asked: '100.00',
                opened: '70.00',
                currency: 'EUR',
                cause: 'used_up'
            },
            GIVEN
        ),
        {
            review: {
                reason: TaskReason.return_refund_short,
                params: { asked: '100.00', opened: '70.00', currency: 'EUR', cause: 'used_up' }
            },
            links: [link(TaskLinkType.return, 'rt1'), ORDER],
            routeSet: 'ReturnReceiving',
            dueAt: GIVEN
        }
    ],
    [
        TaskReason.dispute_needs_proof,
        disputeNeedsProofOpening({ ...REPORTED, evidenceDueBy: '2030-05-20T00:00:00.000Z' }, GIVEN),
        {
            review: {
                reason: TaskReason.dispute_needs_proof,
                params: {
                    disputeKind: 'chargeback',
                    disputeReason: 'fraudulent',
                    evidenceDueBy: '2030-05-20T00:00:00.000Z'
                }
            },
            links: [DISPUTE, PAYMENT, ORDER],
            routeSet: 'PaymentRefunding',
            dueAt: new Date('2030-05-20T00:00:00.000Z')
        }
    ],
    [
        TaskReason.dispute_awaiting_bank,
        disputeAwaitingBankOpening({ paymentId: 'p1', disputeId: 'dp1' }, NOW),
        {
            review: { reason: TaskReason.dispute_awaiting_bank },
            links: [DISPUTE, PAYMENT],
            routeSet: 'PaymentRefunding',
            dueAt: inDays(75),
            noDueSoon: true
        }
    ],
    [
        TaskReason.paid_without_hold,
        paidWithoutHoldOpening('o1', NOW),
        {
            review: { reason: TaskReason.paid_without_hold },
            links: [ORDER],
            routeSet: 'InventoryManagement',
            dueAt: inHours(4)
        }
    ],
    [
        TaskReason.tax_rate_missing,
        taxRateMissingOpening('books', NOW),
        {
            review: { reason: TaskReason.tax_rate_missing },
            links: [link(TaskLinkType.tax_class, 'books')],
            routeSet: 'TaxRuleManagement',
            dueAt: inHours(4)
        }
    ],
    [
        TaskReason.consent_due,
        consentDueOpening(delay(), 'IT', 'Europe/Rome'),
        {
            review: { reason: TaskReason.consent_due, params: { legalDay: '2030-07-01' } },
            links: [link(TaskLinkType.fulfillment_order, 'fo1'), ORDER],
            routeSet: 'OrderEditing',
            dueAt: DAY_BEFORE_AGREED_PLUS_30
        }
    ],
    [
        TaskReason.account_review,
        accountReviewOpening('u1', NOW),
        {
            review: { reason: TaskReason.account_review },
            links: [link(TaskLinkType.user, 'u1')],
            routeSet: 'PurchaseHoldManagement',
            // The person it is about, so their export and erasure follow the review.
            subjectId: 'u1',
            dueAt: inHours(72)
        }
    ],
    [
        TaskReason.credit_note_short,
        creditNoteShortOpening(
            {
                orderId: 'o1',
                paymentId: 'p1',
                asked: '40.00',
                credited: '30.00',
                uncovered: '10.00',
                currency: 'EUR',
                overRefunded: true,
                byHandNotes: [{ number: '2030/000002', total: '30.00', reversible: true }]
            },
            NOW
        ),
        {
            review: {
                reason: TaskReason.credit_note_short,
                params: {
                    asked: '40.00',
                    credited: '30.00',
                    uncovered: '10.00',
                    currency: 'EUR',
                    overRefunded: true,
                    byHandNotes: [{ number: '2030/000002', total: '30.00', reversible: true }]
                }
            },
            links: [PAYMENT, ORDER],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.credited_twice,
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
        {
            review: {
                reason: TaskReason.credited_twice,
                params: {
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
                }
            },
            links: [ORDER],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.canceled_without_refund,
        canceledWithoutRefundOpening('o1', NOW),
        {
            review: { reason: TaskReason.canceled_without_refund },
            links: [ORDER],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.einvoice_rejected,
        einvoiceRejectedOpening(
            {
                orderId: 'o1',
                documentId: 'd1',
                number: '2030/000001',
                rejection: 'never_issued',
                reason: 'bad VAT number'
            },
            NOW
        ),
        {
            review: {
                reason: TaskReason.einvoice_rejected,
                params: {
                    number: '2030/000001',
                    rejection: 'never_issued',
                    networkReason: 'bad VAT number'
                }
            },
            links: [ORDER],
            routeSet: 'OrderEditing',
            dueAt: inDays(2)
        }
    ],
    [
        TaskReason.digital_cross_border_paused,
        digitalPausedOpening({ year: 2030, reason: 'stop_mark' }, NOW),
        {
            review: {
                reason: TaskReason.digital_cross_border_paused,
                params: { cause: 'stop_mark' }
            },
            links: [YEAR],
            routeSet: 'InvoicingSettingManagement',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.digital_cross_border_near_pause,
        digitalNearPauseOpening(
            { year: 2030, count: '9100.00', stopMark: '10000.00', currency: 'EUR' },
            NOW
        ),
        {
            review: {
                reason: TaskReason.digital_cross_border_near_pause,
                params: { count: '9100.00', stopMark: '10000.00', currency: 'EUR' }
            },
            links: [YEAR],
            routeSet: 'InvoicingSettingManagement',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.digital_country_unverified,
        digitalCountryUnverifiedOpening('o1', NOW),
        {
            review: { reason: TaskReason.digital_country_unverified },
            links: [ORDER],
            routeSet: 'OrderEditing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.invoice_reissue_review,
        invoiceReissueReviewOpening(
            {
                orderId: 'o1',
                number: '2030/000002',
                adjustments: [{ category: 'S', rate: 0.22, amount: '5.00' }],
                currency: 'EUR'
            },
            NOW
        ),
        {
            review: {
                reason: TaskReason.invoice_reissue_review,
                params: {
                    number: '2030/000002',
                    currency: 'EUR',
                    adjustments: [{ category: 'S', rate: 0.22, amount: '5.00' }]
                }
            },
            links: [ORDER],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.tax_category_review,
        taxCategoryReviewOpening(
            {
                orderId: 'o1',
                paidOn: '2030-05-01',
                lines: [{ productId: 'pr1', taxClass: 'books', zeroSince: '2030-04-01' }]
            },
            NOW
        ),
        {
            review: {
                reason: TaskReason.tax_category_review,
                params: {
                    paidOn: '2030-05-01',
                    lines: [{ productId: 'pr1', taxClass: 'books', zeroSince: '2030-04-01' }]
                }
            },
            links: [ORDER],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.line_category_blocked,
        lineCategoryBlockedOpening(
            {
                orderId: 'o1',
                invoiceNumber: '2030/000001',
                productId: 'pr1',
                title: 'Lamp',
                category: 'Z',
                rate: 0.22,
                currency: 'EUR',
                notes: [
                    { number: 'CN-1', amount: '12.00', total: '20.00', reversible: true },
                    { number: 'CN-2', amount: '7.00', total: '7.00', reversible: false }
                ],
                adjustment: '-20.00'
            },
            NOW
        ),
        {
            review: {
                reason: TaskReason.line_category_blocked,
                params: {
                    number: '2030/000001',
                    title: 'Lamp',
                    category: 'Z',
                    rate: 0.22,
                    currency: 'EUR',
                    notes: [
                        { number: 'CN-1', amount: '12.00', total: '20.00', reversible: true },
                        { number: 'CN-2', amount: '7.00', total: '7.00', reversible: false }
                    ],
                    adjustment: '-20.00'
                }
            },
            links: [ORDER, link(TaskLinkType.product, 'pr1')],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ],
    [
        TaskReason.stamp_outside_sdi,
        stampOutsideSdiOpening(
            { orderId: 'o1', number: '2030/000003', documentKind: 'credit_note' },
            NOW
        ),
        {
            review: {
                reason: TaskReason.stamp_outside_sdi,
                params: { number: '2030/000003', documentKind: 'credit_note' }
            },
            links: [ORDER],
            routeSet: 'CreditNoteIssuing',
            dueAt: inDays(5)
        }
    ]
];

describe('what each shop situation opens', () => {
    it('has a row for every reason the shop opens', () => {
        // `export_failed` is opened by account-tasks, which tests it itself.
        expect(ROWS.map(([reason]) => reason).toSorted()).toEqual(
            Object.values(TaskReason)
                .filter((reason) => reason !== TaskReason.export_failed)
                .toSorted()
        );
    });

    it.each(ROWS)(
        '%s: its figures, records, set and due date, and no text',
        (_name, opening, row) => {
            expect(opening).toEqual({ kind: TaskKind.review, ...row });
            expect(PERMISSION_SETS.map((set) => set.name)).toContain(row.routeSet);
        }
    );
});

describe('consentDueOpening — a delay the buyer must be asked about', () => {
    it('opens when the new date is past agreed + 30 days', () => {
        const expectedAt = new Date(AGREED_PLUS_30.getTime() + DAY_MS).toISOString();
        expect(consentDueOpening(delay({ expectedAt }), 'IT', 'Europe/Rome')?.dueAt).toEqual(
            DAY_BEFORE_AGREED_PLUS_30
        );
    });

    it('does not open for a new date inside agreed + 30 days, the grace the law allows', () => {
        const expectedAt = AGREED_PLUS_30.toISOString();
        expect(consentDueOpening(delay({ expectedAt }), 'IT', 'Europe/Rome')).toBeUndefined();
    });

    it('measures a later slip against the date the buyer now holds, and is due a day before it', () => {
        const promisedAt = '2030-07-15T00:00:00.000Z';
        const inside = consentDueOpening(
            delay({ promisedAt, expectedAt: promisedAt }),
            'IT',
            'Europe/Rome'
        );
        const later = consentDueOpening(
            delay({ promisedAt, expectedAt: '2030-07-16T00:00:00.000Z' }),
            'IT',
            'Europe/Rome'
        );
        const none = consentDueOpening(delay({ promisedAt }), 'IT', 'Europe/Rome');
        expect(inside).toBeUndefined();
        expect(later?.dueAt).toEqual(new Date('2030-07-14T00:00:00.000Z'));
        expect(none?.dueAt).toEqual(new Date('2030-07-14T00:00:00.000Z'));
    });

    it('names the legal day on the shop’s own calendar', () => {
        const late = delay({ promisedAt: '2030-07-15T23:00:00.000Z' });

        expect(consentDueOpening(late, 'IT', 'Europe/Rome')?.review).toMatchObject({
            params: { legalDay: '2030-07-16' }
        });
        expect(consentDueOpening(late, 'IT', 'UTC')?.review).toMatchObject({
            params: { legalDay: '2030-07-15' }
        });
    });

    it('never opens for a buyer who was told there is no date yet: the earlier review stands', () => {
        expect(
            consentDueOpening(delay({ promisedAt: undefined }), 'IT', 'Europe/Rome')
        ).toBeUndefined();
    });

    /**
     * The six jurisdictions the FTC Rule binds: written out, not read
     * from the constant under test.
     *
     * @see docs/modules/shop-tasks.md#the-shop-s-to-dos
     */
    it.each(['US', 'PR', 'GU', 'VI', 'AS', 'MP'])(
        'opens for a shop in %s, whatever the destination',
        (country) => {
            expect(
                consentDueOpening(delay({ shipCountry: 'IT' }), country, 'Europe/Rome')
            ).toBeDefined();
            expect(
                consentDueOpening(delay({ shipCountry: undefined }), country, 'Europe/Rome')
            ).toBeDefined();
        }
    );

    it.each(['US', 'PR', 'GU', 'VI', 'AS', 'MP'])(
        'opens for a shop elsewhere shipping to %s',
        (shipCountry) => {
            expect(consentDueOpening(delay({ shipCountry }), 'DE', 'Europe/Rome')).toBeDefined();
        }
    );

    it.each([['DE'], [undefined]])(
        'never opens for a shop outside the rule shipping to %s',
        (shipCountry) => {
            expect(consentDueOpening(delay({ shipCountry }), 'IT', 'Europe/Rome')).toBeUndefined();
            expect(
                consentDueOpening(delay({ shipCountry }), undefined, 'Europe/Rome')
            ).toBeUndefined();
        }
    );
});

describe('figures the event may leave out', () => {
    it('leaves a figure the provider did not report absent, never undefined', () => {
        const { review } = amountMismatchOpening(
            {
                paymentId: 'p1',
                orderId: 'o1',
                fields: ['amount'],
                expected: { amount: '50.00', currency: 'EUR' },
                received: {}
            },
            GIVEN
        );

        // Strict: an `undefined` figure would be a key the contract does not allow as absent.
        expect(review).toStrictEqual({
            reason: TaskReason.amount_mismatch,
            params: {
                fields: ['amount'],
                expected: { amount: '50.00', currency: 'EUR' },
                received: {}
            }
        });
    });

    it('dates a dispute by the fallback when the provider set no evidence date', () => {
        const opening = disputeNeedsProofOpening(REPORTED, GIVEN);

        expect(opening.dueAt).toEqual(GIVEN);
        expect(opening.review).toEqual({
            reason: TaskReason.dispute_needs_proof,
            params: { disputeKind: 'chargeback', disputeReason: 'fraudulent' }
        });
    });
});

describe('a refund owed again after a dispute', () => {
    const refund = {
        refundId: 'r1',
        orderId: 'o1',
        amount: '30.00',
        currency: 'EUR',
        reversed: false,
        bankKept: true
    };

    it('opens as the refusal it was, saying how the dispute ended', () => {
        expect(refundOwedAfterDisputeOpening(refund, GIVEN)).toEqual({
            kind: TaskKind.review,
            review: {
                reason: TaskReason.refund_refused,
                params: { afterDispute: { amount: '30.00', currency: 'EUR', bankKept: true } }
            },
            routeSet: 'PaymentRefunding',
            links: [REFUND, ORDER],
            dueAt: GIVEN
        });
    });

    it('opens as a reversal for a refund the bank took back, with the legal deadline', () => {
        const opening = refundOwedAfterDisputeOpening(
            { ...refund, bankKept: false, reversed: true },
            GIVEN,
            { rule: 'withdrawal', day: '2030-05-20' }
        );

        expect(opening.review).toEqual({
            reason: TaskReason.refund_reversed,
            params: {
                legal: { rule: 'withdrawal', day: '2030-05-20' },
                afterDispute: { amount: '30.00', currency: 'EUR', bankKept: false }
            }
        });
    });

    /** The `afterDispute` figures of the review opened for `overrides`. */
    const figuresFor = (overrides: object) =>
        refundOwedAfterDisputeOpening({ ...refund, ...overrides }, GIVEN).review;

    it.each([
        ['the bank kept money in another currency', { otherCurrency: 'USD' }, 'otherCurrency'],
        ['the shop won after losing', { bankKept: false, followsFlip: true }, 'followsFlip'],
        [
            'a returned refund is owed again',
            { bankKept: false, markedReturned: true },
            'markedReturned'
        ]
    ])('says it when %s', (_name, overrides, figure) => {
        expect(figuresFor(overrides)).toHaveProperty(`params.afterDispute.${figure}`);
    });

    it.each([
        [
            'another currency, the shop having won',
            { bankKept: false, otherCurrency: 'USD' },
            'otherCurrency'
        ],
        ['a flip while the bank still keeps money', { followsFlip: true }, 'followsFlip']
    ])('leaves out %s: it changes nothing staff do', (_name, overrides, figure) => {
        expect(figuresFor(overrides)).not.toHaveProperty(`params.afterDispute.${figure}`);
    });
});

describe('a dispute is a record of its own', () => {
    it('keys both dispute reviews by the dispute, so two disputes on one payment never share one', () => {
        const first = disputeNeedsProofOpening(REPORTED, GIVEN);
        const second = disputeNeedsProofOpening({ ...REPORTED, disputeId: 'dp2' }, GIVEN);

        expect(openKeyOf(first.review.reason, first.links)).not.toBe(
            openKeyOf(second.review.reason, second.links)
        );
    });
});
