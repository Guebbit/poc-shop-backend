/**
 * @module
 * `reissueAfter` — what staff issue again by hand once a note is reversed, and why they ask the
 * accountant first. The default order is a 100.00 lamp at 22% and four 15.00 books at 10%: 160.00.
 * Pure data in, goods and an amount out; `../integration/documents-read.test.ts` covers the rows.
 */
import { toMinorUnits } from '@domain-primitives/money';
import { reissueAfter, type FrozenLine, type ReissueFacts, type ReissueNote } from '../../domain';

/** The two products' ids. */
const LAMP = '64b64c4f4f4f4f4f4f4f4f01';

/** See {@link LAMP}. */
const BOOK = '64b64c4f4f4f4f4f4f4f4f02';

/** The lamp as the invoice lists it: one, at its sold price. */
const lampLine: FrozenLine = {
    productId: LAMP,
    title: 'Lamp',
    quantity: 1,
    unitPrice: '100.00',
    taxRate: 0.22
};

/** Books as the invoice lists them. */
const bookLine = (quantity: number): FrozenLine => ({
    productId: BOOK,
    title: 'Book',
    quantity,
    unitPrice: '15.00',
    taxRate: 0.1
});

/** A line with no product: goodwill, or what a refund's note moved to another row. */
const bare = (unitPrice: string, taxRate = 0.22): FrozenLine => ({
    title: 'Adjustment',
    quantity: 1,
    unitPrice,
    taxRate
});

/** The invoice's two VAT rows, the lamp's and the books'. */
const rows = (lamp: string, books: string) => [
    { category: 'S' as const, rate: 0.22, grossAmount: lamp },
    { category: 'S' as const, rate: 0.1, grossAmount: books }
];

/** A note by hand for goods. */
const hand = (id: string, grandTotal: string, lines: FrozenLine[]): ReissueNote => ({
    id,
    reason: 'return',
    onLiveInvoice: true,
    grandTotal,
    lines
});

/** The lamp taken back by hand. */
const handLamp = (id = 'hand') => hand(id, '100.00', [{ ...lampLine, returnedUnits: 1 }]);

/** Books taken back by hand. */
const handBooks = (id: string, units: number) =>
    hand(id, `${String(units * 15)}.00`, [{ ...bookLine(units), returnedUnits: units }]);

/** A goodwill note by hand. */
const goodwill = (id: string, grandTotal: string): ReissueNote => ({
    id,
    reason: 'goodwill',
    onLiveInvoice: true,
    grandTotal,
    lines: [bare(grandTotal)]
});

/** A refund's own note. */
const ofRefund = (refundId: string, grandTotal: string, lines: FrozenLine[]): ReissueNote => ({
    id: `note-${refundId}`,
    reason: 'refund',
    refundId,
    onLiveInvoice: true,
    grandTotal,
    lines
});

/** A settled refund that names goods. */
const goodsRefund = (refundId: string, amount: string, ...lines: [string, number][]) => ({
    refundId,
    amount,
    goods: {
        lines: lines.map(([productId, quantity]) => ({ productId, quantity })),
        shipping: '0.00'
    }
});

/** The default order, with what a case changes. */
const facts = (over: Partial<ReissueFacts> = {}): ReissueFacts => ({
    currency: 'EUR',
    first: {
        taxSummary: rows('100.00', '60.00'),
        lines: [lampLine, bookLine(4)]
    },
    unitsBack: new Map(),
    live: {
        taxSummary: rows('100.00', '60.00'),
        lines: [lampLine, bookLine(4)]
    },
    notes: [],
    refunds: [],
    bankKept: false,
    ...over
});

/** What the books row of the invoice is when the books are ten: 250.00 in all. */
const tenBooks = {
    first: {
        taxSummary: rows('100.00', '150.00'),
        lines: [lampLine, bookLine(10)]
    },
    live: {
        taxSummary: rows('100.00', '150.00'),
        lines: [lampLine, bookLine(10)]
    }
};

/** A live invoice reissued without the lamp: the books alone. */
const booksOnly = {
    taxSummary: [{ category: 'S' as const, rate: 0.1, grossAmount: '60.00' }],
    lines: [bookLine(4)]
};

/** The two notes a correction leaves on the replaced invoice: the lamp by hand, then the cancellation. */
const replaced: ReissueNote[] = [
    { ...handLamp('hand-lamp'), onLiveInvoice: false },
    {
        id: 'cancel',
        reason: 'correction',
        onLiveInvoice: false,
        grandTotal: '60.00',
        lines: [bookLine(4)]
    }
];

/**
 * Run the rule on the note `id` of the facts.
 *
 * @throws Error when the facts hold no such note.
 */
const after = (id: string, over: Partial<ReissueFacts>) => {
    const order = facts(over);
    const note = order.notes.find((one) => one.id === id);
    if (!note) throw new Error(`no note ${id}`);
    return reissueAfter(note, order);
};

/** An amount as the rule answers it. */
const euros = (amount: string) => toMinorUnits(amount, 'EUR');

describe('reissueAfter: the units of a duplicate', () => {
    const twoBooks = [ofRefund('r1', '15.00', [{ ...bookLine(1), returnedUnits: 1 }])];
    const refunds = [goodsRefund('r1', '15.00', [BOOK, 1])];

    it('issues nothing again when both books by hand are beyond what came back (2+1/1)', () => {
        const result = after('hand', {
            unitsBack: new Map([[BOOK, 1]]),
            notes: [handBooks('hand', 2), ...twoBooks],
            refunds
        });

        expect(result).toMatchObject({ goods: [], amount: euros('0') });
    });

    it('issues one again when one of the two came back (2+1/2)', () => {
        const result = after('hand', {
            unitsBack: new Map([[BOOK, 2]]),
            notes: [handBooks('hand', 2), ...twoBooks],
            refunds
        });

        expect(result).toMatchObject({ goods: [{ title: 'Book', quantity: 1 }], amount: 0 });
    });

    it('issues the lamp of the same note again, which no refund credited', () => {
        const note = hand('hand', '130.00', [
            { ...bookLine(2), returnedUnits: 2 },
            { ...lampLine, returnedUnits: 1 }
        ]);

        const result = after('hand', {
            unitsBack: new Map([[BOOK, 1]]),
            notes: [note, ...twoBooks],
            refunds
        });

        expect(result).toMatchObject({ goods: [{ title: 'Lamp', quantity: 1 }], amount: 0 });
    });
});

describe('reissueAfter: what is left to issue after a reversal', () => {
    it('the lamp by hand, then returned: 40.00 as goodwill, to be checked for its VAT', () => {
        const result = after('hand', {
            unitsBack: new Map([[LAMP, 1]]),
            notes: [
                handLamp(),
                ofRefund('r1', '60.00', [
                    { ...lampLine, unitPrice: '0.00', returnedUnits: 1 },
                    bare('60.00', 0.1)
                ])
            ],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])]
        });

        expect(result).toEqual({
            goods: [],
            amount: euros('40.00'),
            accountantFirst: ['moved_rate', 'several_rates']
        });
    });

    it('150.00 goodwill, then a book returned: 5.00 as goodwill', () => {
        const result = after('gift', {
            unitsBack: new Map([[BOOK, 1]]),
            notes: [
                goodwill('gift', '150.00'),
                ofRefund('r1', '10.00', [
                    { ...bookLine(1), unitPrice: '3.75', returnedUnits: 1 },
                    bare('6.25')
                ])
            ],
            refunds: [goodsRefund('r1', '15.00', [BOOK, 1])]
        });

        expect(result).toEqual({
            goods: [],
            amount: euros('5.00'),
            accountantFirst: ['moved_rate', 'several_rates']
        });
    });

    it('160.00 goodwill, then the lamp returned with no note: the lamp as goods', () => {
        const result = after('gift', {
            unitsBack: new Map([[LAMP, 1]]),
            notes: [goodwill('gift', '160.00')],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])]
        });

        expect(result).toEqual({
            goods: [{ title: 'Lamp', quantity: 1 }],
            amount: 0,
            accountantFirst: []
        });
    });

    it('two goodwill notes of 80.00 and the lamp with no note: 20.00, no goods', () => {
        const result = after('one', {
            unitsBack: new Map([[LAMP, 1]]),
            notes: [goodwill('one', '80.00'), goodwill('two', '80.00')],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])]
        });

        expect(result).toMatchObject({ goods: [], amount: euros('20.00') });
    });

    it('the first of the two reversed and nothing issued yet: the second gives the lamp', () => {
        const result = after('two', {
            unitsBack: new Map([[LAMP, 1]]),
            notes: [goodwill('two', '80.00')],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])]
        });

        expect(result).toMatchObject({ goods: [{ title: 'Lamp', quantity: 1 }], amount: 0 });
    });

    it('ten books, 50.00 goodwill, the lamp returned: nothing, but the VAT moved', () => {
        const result = after('gift', {
            unitsBack: new Map([[LAMP, 1]]),
            ...tenBooks,
            notes: [
                goodwill('gift', '50.00'),
                ofRefund('r1', '100.00', [
                    { ...lampLine, unitPrice: '80.00', returnedUnits: 1 },
                    bare('20.00', 0.1)
                ])
            ],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])]
        });

        expect(result).toEqual({ goods: [], amount: 0, accountantFirst: ['moved_rate'] });
    });

    it('books by hand and 100.00 goodwill, two refunds with no note: 55.00, the book has no unit left', () => {
        const result = after('gift', {
            unitsBack: new Map([
                [BOOK, 1],
                [LAMP, 1]
            ]),
            notes: [handBooks('hand', 4), goodwill('gift', '100.00')],
            refunds: [goodsRefund('r1', '15.00', [BOOK, 1]), goodsRefund('r2', '100.00', [LAMP, 1])]
        });

        expect(result).toMatchObject({ goods: [], amount: euros('55.00') });
    });

    it('a deducted refund with no note is not the goods: its money is issued as an amount', () => {
        const result = after('gift', {
            unitsBack: new Map([[LAMP, 1]]),
            notes: [goodwill('gift', '160.00')],
            refunds: [goodsRefund('r1', '90.00', [LAMP, 1])]
        });

        expect(result).toMatchObject({ goods: [], amount: euros('90.00') });
    });

    it.each([
        ['the lamp alone', goodsRefund('r1', '100.00', [LAMP, 1])],
        [
            'the lamp and a book, neither of the two',
            goodsRefund('r1', '115.00', [LAMP, 1], [BOOK, 1])
        ]
    ])('never lists a product the live invoice has no line for: %s', (_case, refund) => {
        const result = after('gift', {
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 1]
            ]),
            live: booksOnly,
            notes: [...replaced, goodwill('gift', '60.00')],
            refunds: [refund]
        });

        expect(result.goods).toEqual([]);
    });
});

/** Lamps at 122.00 each, as an invoice or a note lists them. */
const lamps = (quantity: number): FrozenLine => ({
    ...lampLine,
    quantity,
    unitPrice: '122.00'
});

describe('reissueAfter: the three lamps at 122.00', () => {
    const order = {
        first: {
            taxSummary: [{ category: 'S' as const, rate: 0.22, grossAmount: '366.00' }],
            lines: [lamps(3)]
        },
        live: {
            taxSummary: [{ category: 'S' as const, rate: 0.22, grossAmount: '366.00' }],
            lines: [lamps(3)]
        }
    };
    /** One return of two lamps: its note is cut to the one lamp the invoice had room for. */
    const returned = [goodsRefund('r1', '244.00', [LAMP, 2])];
    const returnNote = ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 2 }]);
    const one = (id: string) => hand(id, '122.00', [{ ...lamps(1), returnedUnits: 1 }]);

    it.each(['a', 'b'])('two returned, two notes of 1 by hand: 0.00 for note %s', (id) => {
        const result = after(id, {
            unitsBack: new Map([[LAMP, 2]]),
            ...order,
            notes: [one('a'), one('b'), returnNote],
            refunds: returned
        });

        expect(result).toEqual({ goods: [], amount: 0, accountantFirst: ['other_notes'] });
    });

    it('two returned, one note of 2 by hand: 122.00', () => {
        const result = after('hand', {
            unitsBack: new Map([[LAMP, 2]]),
            ...order,
            notes: [hand('hand', '244.00', [{ ...lamps(2), returnedUnits: 2 }]), returnNote],
            refunds: returned
        });

        expect(result).toEqual({ goods: [], amount: euros('122.00'), accountantFirst: [] });
    });

    it('two separate returns, one note of 2: the same money, as one lamp', () => {
        const result = after('hand', {
            unitsBack: new Map([[LAMP, 2]]),
            ...order,
            notes: [
                hand('hand', '244.00', [{ ...lamps(2), returnedUnits: 2 }]),
                ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 1 }])
            ],
            refunds: [
                goodsRefund('r1', '122.00', [LAMP, 1]),
                goodsRefund('r2', '122.00', [LAMP, 1])
            ]
        });

        expect(result).toMatchObject({ goods: [{ title: 'Lamp', quantity: 1 }], amount: 0 });
    });
});

describe('reissueAfter: why the accountant comes first', () => {
    const moved = ofRefund('r1', '40.00', [bare('40.00', 0.1)]);
    const lampRefund = goodsRefund('r1', '100.00', [LAMP, 1]);

    it('moved_rate and other_notes after a correction, the other note on a replaced invoice', () => {
        const result = after('gift', {
            unitsBack: new Map([[LAMP, 1]]),
            live: booksOnly,
            notes: [...replaced, goodwill('gift', '20.00'), moved],
            refunds: [lampRefund]
        });

        expect(result).toEqual({
            goods: [],
            amount: 0,
            accountantFirst: ['moved_rate', 'other_notes']
        });
    });

    it('moved_rate for a refund that names a product the live invoice dropped, its note naming only the book', () => {
        const result = after('gift', {
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 1]
            ]),
            live: booksOnly,
            notes: [
                ...replaced,
                goodwill('gift', '20.00'),
                ofRefund('r1', '40.00', [{ ...bookLine(1), unitPrice: '40.00', returnedUnits: 1 }])
            ],
            refunds: [goodsRefund('r1', '115.00', [LAMP, 1], [BOOK, 1])]
        });

        expect(result.accountantFirst).toContain('moved_rate');
    });

    it('no moved_rate when every VAT row is the same', () => {
        const flat = {
            taxSummary: [{ category: 'S' as const, rate: 0.22, grossAmount: '160.00' }],
            lines: [lampLine, { ...bookLine(4), taxRate: 0.22 }]
        };
        const result = after('hand', {
            unitsBack: new Map([[LAMP, 1]]),
            first: flat,
            live: flat,
            notes: [handLamp(), ofRefund('r1', '60.00', [bare('60.00')])],
            refunds: [lampRefund]
        });

        expect(result).toEqual({ goods: [], amount: euros('40.00'), accountantFirst: [] });
    });

    it('no moved_rate when only a goodwill refund’s note stands', () => {
        const result = after('gift', {
            notes: [goodwill('gift', '20.00'), ofRefund('r1', '20.00', [bare('20.00', 0.1)])],
            refunds: [{ refundId: 'r1', amount: '20.00' }]
        });

        expect(result.accountantFirst).not.toContain('moved_rate');
    });

    it('bank_kept at any amount', () => {
        const zero = after('gift', { notes: [goodwill('gift', '20.00')], bankKept: true });
        const above = after('gift', {
            notes: [goodwill('gift', '160.00')],
            refunds: [{ refundId: 'r1', amount: '20.00' }],
            bankKept: true
        });

        expect([zero.amount, above.amount]).toEqual([0, euros('20.00')]);
        expect(zero.accountantFirst).toContain('bank_kept');
        expect(above.accountantFirst).toContain('bank_kept');
    });

    it('no other_notes with two goodwill notes and no refund, and empty lists for a plain one', () => {
        const two = after('one', {
            notes: [goodwill('one', '20.00'), goodwill('two', '20.00')]
        });
        const plain = after('one', { notes: [goodwill('one', '20.00')] });

        expect(two).toEqual({ goods: [], amount: 0, accountantFirst: [] });
        expect(plain).toEqual({ goods: [], amount: 0, accountantFirst: [] });
    });
});

/** An order of `count` lamps at 122.00, invoiced once. */
const lampsOrder = (count: number) => {
    const total = `${String(count * 122)}.00`;
    const invoice = {
        taxSummary: [{ category: 'S' as const, rate: 0.22, grossAmount: total }],
        lines: [lamps(count)]
    };
    return { first: invoice, live: invoice };
};

/** Lamps taken back by hand, at 122.00 each. */
const handLamps = (id: string, units: number) =>
    hand(id, `${String(units * 122)}.00`, [{ ...lamps(units), returnedUnits: units }]);

/** A settled refund of lamps, at 122.00 each. */
const lampsRefund = (refundId: string, units: number) =>
    goodsRefund(refundId, `${String(units * 122)}.00`, [LAMP, units]);

/** The lamp and one book taken back by hand. */
const handLampAndBook = hand('hand', '115.00', [
    { ...lampLine, returnedUnits: 1 },
    { ...bookLine(1), returnedUnits: 1 }
]);

/** A note a correction wrote to cancel what was left of an invoice. */
const cancellation = (grandTotal: string): ReissueNote => ({
    id: 'cancel',
    reason: 'correction',
    onLiveInvoice: false,
    grandTotal,
    lines: [bare(grandTotal)]
});

/** A note on an invoice a correction replaced. */
const onReplaced = (note: ReissueNote): ReissueNote => ({ ...note, onLiveInvoice: false });

describe('reissueAfter: goods by hand no refund pays for, and every unit counted once', () => {
    it('counts the units on the other notes by hand, of a replaced invoice too', () => {
        const result = after('gift', {
            live: {
                taxSummary: rows('100.00', '30.00'),
                lines: [lampLine, bookLine(2)]
            },
            notes: [
                onReplaced(handBooks('hand', 2)),
                cancellation('130.00'),
                goodwill('gift', '50.00'),
                ofRefund('r1', '80.00', [
                    { ...lampLine, unitPrice: '61.53', returnedUnits: 1 },
                    bare('18.47', 0.1)
                ])
            ],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])],
            unitsBack: new Map([[LAMP, 1]])
        });

        expect(result).toEqual({
            goods: [],
            amount: euros('20.00'),
            accountantFirst: ['moved_rate', 'several_rates']
        });
    });

    it('takes a refund that names no goods as the money of goods by hand no refund names', () => {
        const result = after('hand', {
            notes: [
                hand('hand', '145.00', [
                    { ...lampLine, returnedUnits: 1 },
                    { ...bookLine(3), returnedUnits: 3 }
                ]),
                ofRefund('r1', '15.00', [{ ...bookLine(1), returnedUnits: 2 }])
            ],
            refunds: [goodsRefund('r1', '30.00', [BOOK, 2]), { refundId: 'r2', amount: '50.00' }],
            unitsBack: new Map([[BOOK, 2]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Lamp', quantity: 1 }],
            amount: euros('15.00'),
            accountantFirst: ['several_rates']
        });
    });

    it('counts as unpaid at most the units by hand, whatever else came back', () => {
        const result = after('hand', {
            notes: [
                handLampAndBook,
                ofRefund('r1', '45.00', [
                    { ...lampLine, unitPrice: '0.00', returnedUnits: 1 },
                    { ...bookLine(1), returnedUnits: 1 },
                    bare('30.00', 0.1)
                ])
            ],
            refunds: [goodsRefund('r1', '115.00', [LAMP, 1], [BOOK, 1])],
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 3]
            ])
        });

        expect(result).toEqual({
            goods: [{ title: 'Book', quantity: 1 }],
            amount: euros('70.00'),
            accountantFirst: ['moved_rate', 'several_rates']
        });
    });

    it('lists no unit of this note the order has none left of, a bounced refund’s note counted', () => {
        const invoice = {
            taxSummary: rows('100.00', '30.00'),
            lines: [lampLine, bookLine(2)]
        };
        const moved = [{ ...bookLine(1), unitPrice: '0.00', returnedUnits: 1 }, bare('15.00')];
        const result = after('hand', {
            first: invoice,
            live: invoice,
            notes: [
                handBooks('hand', 2),
                ofRefund('r1', '15.00', moved),
                ofRefund('r2', '15.00', moved)
            ],
            refunds: [goodsRefund('r2', '15.00', [BOOK, 1])],
            unitsBack: new Map([[BOOK, 2]])
        });

        expect(result).toEqual({ goods: [], amount: 0, accountantFirst: ['moved_rate'] });
    });

    it('leaves out a refund with no note whose units the notes of other refunds already credit', () => {
        const result = after('two', {
            ...lampsOrder(4),
            notes: [
                handLamps('one', 1),
                handLamps('two', 2),
                ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 2 }])
            ],
            refunds: [lampsRefund('r1', 2), lampsRefund('r2', 1)],
            unitsBack: new Map([[LAMP, 3]])
        });

        expect(result).toEqual({ goods: [], amount: euros('122.00'), accountantFirst: [] });
    });

    it('lists one unit that came back once, not once for each refund with no note', () => {
        const result = after('gift', {
            ...lampsOrder(4),
            notes: [handLamps('one', 1), goodwill('gift', '366.00')],
            refunds: [
                lampsRefund('r1', 1),
                lampsRefund('r2', 1),
                { refundId: 'r3', amount: '122.00' }
            ],
            unitsBack: new Map([[LAMP, 2]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Lamp', quantity: 1 }],
            amount: euros('122.00'),
            accountantFirst: []
        });
    });

    it('lists no unit of a refund with no note the order has none left of', () => {
        const result = after('three', {
            ...lampsOrder(4),
            notes: [
                handLamps('three', 3),
                ofRefund('r1', '117.00', [{ ...lamps(1), unitPrice: '117.00', returnedUnits: 1 }]),
                ofRefund('r2', '5.00', [{ ...lamps(1), unitPrice: '5.00', returnedUnits: 2 }])
            ],
            refunds: [lampsRefund('r2', 2), lampsRefund('r3', 1)],
            unitsBack: new Map([[LAMP, 4]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Lamp', quantity: 1 }],
            amount: euros('244.00'),
            accountantFirst: []
        });
    });

    it('never lists the goods of a refund that has its note', () => {
        const result = after('gift', {
            ...lampsOrder(3),
            notes: [
                ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 1 }]),
                goodwill('gift', '244.00')
            ],
            refunds: [lampsRefund('r1', 1), goodsRefund('r2', '239.00', [LAMP, 2])],
            unitsBack: new Map([[LAMP, 3]])
        });

        expect(result).toEqual({ goods: [], amount: euros('239.00'), accountantFirst: [] });
    });

    it('does not list goods whose value is not the refund’s amount: a delivery went back with them', () => {
        const invoice = {
            taxSummary: rows('105.00', '60.00'),
            lines: [lampLine, bookLine(4)]
        };
        const result = after('gift', {
            first: invoice,
            live: invoice,
            notes: [goodwill('gift', '165.00')],
            refunds: [
                {
                    refundId: 'r1',
                    amount: '105.00',
                    goods: { lines: [{ productId: LAMP, quantity: 1 }], shipping: '5.00' }
                }
            ],
            unitsBack: new Map([[LAMP, 1]])
        });

        expect(result).toEqual({
            goods: [],
            amount: euros('105.00'),
            accountantFirst: ['several_rates']
        });
    });

    it('sees the rates of the live invoice, when the first had one only', () => {
        const books = { ...bookLine(4), taxRate: 0 };
        const result = after('hand', {
            first: {
                taxSummary: [{ category: 'S' as const, rate: 0.22, grossAmount: '160.00' }],
                lines: [lampLine, { ...bookLine(4), taxRate: 0.22 }]
            },
            live: {
                taxSummary: [
                    { category: 'S' as const, rate: 0.22, grossAmount: '100.00' },
                    { category: 'E' as const, rate: 0, grossAmount: '60.00' }
                ],
                lines: [lampLine, books]
            },
            notes: [
                cancellation('160.00'),
                hand('hand', '60.00', [{ ...books, returnedUnits: 4 }]),
                ofRefund('r1', '30.00', [
                    { ...books, quantity: 1, unitPrice: '0.00', returnedUnits: 2 },
                    bare('30.00')
                ])
            ],
            refunds: [goodsRefund('r1', '30.00', [BOOK, 2])],
            unitsBack: new Map([[BOOK, 2]])
        });

        expect(result).toEqual({ goods: [], amount: 0, accountantFirst: ['moved_rate'] });
    });

    it('asks nothing about VAT for a note that moved money on a replaced invoice', () => {
        const result = after('gift', {
            first: tenBooks.first,
            live: {
                taxSummary: [{ category: 'S' as const, rate: 0.1, grossAmount: '100.00' }],
                lines: [{ ...bookLine(1), unitPrice: '100.00' }]
            },
            notes: [
                onReplaced(goodwill('early', '50.00')),
                onReplaced(
                    ofRefund('r1', '100.00', [
                        { ...lampLine, unitPrice: '80.00', returnedUnits: 1 },
                        bare('20.00', 0.1)
                    ])
                ),
                cancellation('100.00'),
                goodwill('gift', '20.00')
            ],
            refunds: [goodsRefund('r1', '100.00', [LAMP, 1])],
            unitsBack: new Map([[LAMP, 1]])
        });

        expect(result).toEqual({ goods: [], amount: 0, accountantFirst: ['other_notes'] });
    });

    it('lists nothing of a refund with no note when one of its products is on a note already', () => {
        const result = after('gift', {
            notes: [handBooks('hand', 1), goodwill('gift', '145.00')],
            refunds: [
                goodsRefund('r1', '115.00', [LAMP, 1], [BOOK, 1]),
                { refundId: 'r2', amount: '15.00' }
            ],
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 1]
            ])
        });

        expect(result).toEqual({
            goods: [],
            amount: euros('115.00'),
            accountantFirst: ['several_rates']
        });
    });

    it('lists the lamp of a refund with no note once, three by hand and one other refund noted', () => {
        const result = after('three', {
            ...lampsOrder(4),
            notes: [
                handLamps('three', 3),
                ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 2 }])
            ],
            refunds: [lampsRefund('r1', 2), lampsRefund('r2', 1)],
            unitsBack: new Map([[LAMP, 3]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Lamp', quantity: 1 }],
            amount: euros('122.00'),
            accountantFirst: []
        });
    });

    it('lists one book when the lamp and book by hand each came back', () => {
        const result = after('hand', {
            notes: [
                handLampAndBook,
                ofRefund('r1', '45.00', [
                    { ...lampLine, unitPrice: '0.00', returnedUnits: 1 },
                    bare('45.00', 0.1)
                ])
            ],
            refunds: [
                goodsRefund('r1', '100.00', [LAMP, 1]),
                goodsRefund('r2', '15.00', [BOOK, 1])
            ],
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 1]
            ])
        });

        expect(result).toEqual({
            goods: [{ title: 'Book', quantity: 1 }],
            amount: euros('55.00'),
            accountantFirst: ['moved_rate', 'several_rates']
        });
    });

    it('lists no book another note by hand already credits', () => {
        const result = after('gift', {
            notes: [
                handBooks('hand', 1),
                goodwill('gift', '100.00'),
                ofRefund('r1', '45.00', [
                    { ...lampLine, unitPrice: '31.03', returnedUnits: 1 },
                    bare('13.97', 0.1)
                ])
            ],
            refunds: [
                goodsRefund('r1', '100.00', [LAMP, 1]),
                goodsRefund('r2', '15.00', [BOOK, 1])
            ],
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 1]
            ])
        });

        expect(result).toEqual({
            goods: [],
            amount: euros('55.00'),
            accountantFirst: ['moved_rate', 'several_rates']
        });
    });

    it('counts the units sold on the first invoice, more than the live one still lists', () => {
        const result = after('gift', {
            live: {
                taxSummary: rows('100.00', '45.00'),
                lines: [lampLine, bookLine(3)]
            },
            notes: [
                onReplaced(handBooks('hand', 1)),
                cancellation('145.00'),
                goodwill('gift', '145.00')
            ],
            refunds: [goodsRefund('r1', '45.00', [BOOK, 3])],
            unitsBack: new Map([[BOOK, 4]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Book', quantity: 3 }],
            amount: 0,
            accountantFirst: ['other_notes']
        });
    });

    it('prices a lamp the live invoice no longer lists at what the first one says', () => {
        const result = after('gift', {
            live: booksOnly,
            notes: [...replaced, goodwill('gift', '60.00')],
            refunds: [goodsRefund('r1', '15.00', [BOOK, 1])],
            unitsBack: new Map([[BOOK, 1]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Book', quantity: 1 }],
            amount: 0,
            accountantFirst: ['other_notes']
        });
    });

    it('lists the goods of the oldest refund with no note first', () => {
        const result = after('gift', {
            notes: [goodwill('gift', '130.00'), goodwill('other', '30.00')],
            refunds: [
                goodsRefund('r1', '30.00', [BOOK, 2]),
                goodsRefund('r2', '100.00', [LAMP, 1])
            ],
            unitsBack: new Map([
                [LAMP, 1],
                [BOOK, 2]
            ])
        });

        expect(result).toEqual({
            goods: [{ title: 'Book', quantity: 2 }],
            amount: euros('70.00'),
            accountantFirst: ['several_rates']
        });
    });

    it('adds the lamp of a refund with no note to the lamp of this note', () => {
        const result = after('three', {
            ...lampsOrder(4),
            notes: [
                handLamps('three', 3),
                ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 1 }])
            ],
            refunds: [lampsRefund('r1', 1), lampsRefund('r2', 1)],
            unitsBack: new Map([[LAMP, 3]])
        });

        expect(result).toEqual({
            goods: [{ title: 'Lamp', quantity: 2 }],
            amount: 0,
            accountantFirst: []
        });
    });

    it('takes a refund whose note stands on a replaced invoice as noted', () => {
        const result = after('gift', {
            first: lampsOrder(3).first,
            live: lampsOrder(2).live,
            notes: [
                onReplaced(ofRefund('r1', '122.00', [{ ...lamps(1), returnedUnits: 1 }])),
                cancellation('244.00'),
                goodwill('gift', '244.00')
            ],
            refunds: [lampsRefund('r1', 1), { refundId: 'r2', amount: '122.00' }],
            unitsBack: new Map([[LAMP, 1]])
        });

        expect(result).toEqual({ goods: [], amount: euros('122.00'), accountantFirst: [] });
    });
});
