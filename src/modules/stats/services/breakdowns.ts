/**
 * @module
 * The sales dashboard's tables and snapshots: products, categories, one product over time, the
 * payments mix, the operations rates, customers and the open pipeline. Each is one owner read, or
 * two merged by key.
 */

import { invoicingService } from '@modules/invoicing';
import {
    addMoney,
    NO_MONEY,
    subtractMoney,
    toDecimalString,
    type Money
} from '@domain-primitives/money';
import { orderService } from '@modules/orders';
import { paymentService } from '@modules/payments';
import { returnService } from '@modules/returns';
import type {
    CategoryStats,
    CustomerStats,
    OperationsStats,
    PaymentMix,
    PipelineStats,
    ProductSeries,
    ProductStats
} from '@types';
import { rateOf } from '../domain/figures';
import type { Period, WithoutLimits } from './range';

/** `productId|currency`, the key a product's rows are merged on. */
const productKey = (row: { productId: string; currency: string }): string =>
    `${row.productId}|${row.currency}`;

/**
 * The top products of a period, net of what credit documents took back, plus what debit notes put
 * back: their units, and their net value. A product that only had refunds in the period has its own
 * row, and the ranking is made after the merge. A refund with no product (goodwill) is in no row.
 * @param period - the resolved period
 * @param limit - how many products
 */
export const getProductStats = (
    period: Period,
    limit: number
): Promise<WithoutLimits<ProductStats>> =>
    invoicingService.creditedLines(period.window).then((lines) => {
        const refunded = new Map<string, { title: string; units: number; net: Money }>();
        for (const line of lines) {
            const key = productKey(line);
            const earlier = refunded.get(key);
            refunded.set(key, {
                title: line.title,
                units: (earlier?.units ?? 0) + line.units,
                net: addMoney(earlier?.net ?? NO_MONEY, line.net)
            });
        }
        // The cut must not come before the merge. A refunded product's sold row is read by name, since a
        // debit note can lift it into the top; the extra rows cover the ones a refund pushes out.
        const reversedIds = lines.map(({ productId }) => productId);
        const read = orderService.productTotals(period.window, limit + refunded.size, reversedIds);
        return read.then((sold) => {
            const soldKeys = new Set(sold.map((row) => productKey(row)));
            const rows = [
                ...sold.map((row) => {
                    const back = refunded.get(productKey(row));
                    const unitsReversed = back?.units ?? 0;
                    return {
                        productId: row.productId,
                        title: row.title,
                        currency: row.currency,
                        unitsOrdered: row.units,
                        unitsReversed,
                        netUnits: row.units - unitsReversed,
                        netSales: toDecimalString(
                            subtractMoney(row.netSales, back?.net ?? NO_MONEY),
                            row.currency
                        )
                    };
                }),
                ...lines
                    .filter((line) => !soldKeys.has(productKey(line)))
                    .map((line) => {
                        const back = refunded.get(productKey(line));
                        return {
                            productId: line.productId,
                            title: line.title,
                            currency: line.currency,
                            unitsOrdered: 0,
                            unitsReversed: back?.units ?? 0,
                            netUnits: -(back?.units ?? 0),
                            netSales: toDecimalString(
                                subtractMoney(NO_MONEY, back?.net ?? NO_MONEY),
                                line.currency
                            )
                        };
                    })
            ];
            // One row per product: a product refunded on several orders came out of the loop once per order.
            const merged = new Map(rows.map((row) => [productKey(row), row]));
            return {
                period: period.echo,
                products: [...merged.values()]
                    .toSorted(
                        (a, b) => Number(b.netSales) - Number(a.netSales) || b.netUnits - a.netUnits
                    )
                    .slice(0, limit)
            };
        });
    });

/**
 * Net sales per category, net of what credit documents took back, plus what debit notes put back.
 * Each line of either is placed in the categories its order's own line froze; a refund with no
 * product is in no category.
 * @param period - the resolved period
 */
export const getCategoryStats = (period: Period): Promise<WithoutLimits<CategoryStats>> =>
    Promise.all([
        orderService.categoryTotals(period.window),
        invoicingService.creditedLines(period.window)
    ]).then(([sold, lines]) =>
        orderService.categoriesOfLines(lines).then((categoriesOf) => {
            interface Row {
                category: string;
                currency: string;
                unitsOrdered: number;
                unitsReversed: number;
                sold: Money;
                refunded: Money;
            }
            const rows = new Map<string, Row>();
            const rowOf = (category: string, currency: string): Row => {
                const key = `${category}|${currency}`;
                const row = rows.get(key) ?? {
                    category,
                    currency,
                    unitsOrdered: 0,
                    unitsReversed: 0,
                    sold: NO_MONEY,
                    refunded: NO_MONEY
                };
                rows.set(key, row);
                return row;
            };
            for (const total of sold) {
                const row = rowOf(total.category, total.currency);
                row.unitsOrdered = total.units;
                row.sold = total.netSales;
            }
            for (const line of lines)
                for (const category of categoriesOf.get(`${line.orderId}|${line.productId}`) ??
                    []) {
                    const row = rowOf(category, line.currency);
                    row.unitsReversed += line.units;
                    row.refunded = addMoney(row.refunded, line.net);
                }
            return {
                period: period.echo,
                categories: [...rows.values()]
                    .map((row) => ({ row, net: subtractMoney(row.sold, row.refunded) }))
                    .toSorted(
                        (a, b) => b.net - a.net || a.row.category.localeCompare(b.row.category)
                    )
                    .map(({ row, net }) => ({
                        category: row.category,
                        currency: row.currency,
                        unitsOrdered: row.unitsOrdered,
                        unitsReversed: row.unitsReversed,
                        netSales: toDecimalString(net, row.currency)
                    }))
            };
        })
    );

/**
 * One product's units over time, every bucket present.
 * @param period - the resolved period
 * @param productId - the catalogue product
 */
export const getProductSeries = (
    period: Period,
    productId: string
): Promise<WithoutLimits<ProductSeries>> =>
    Promise.all([
        orderService.productSeries(productId, period.window),
        invoicingService.creditedUnits(period.window, productId)
    ]).then(([sold, refunded]) => {
        const ordered = new Map(sold.buckets.map((row) => [row.bucket.toISOString(), row.units]));
        const reversed = new Map<string, number>();
        for (const row of refunded) {
            const key = row.bucket.toISOString();
            reversed.set(key, (reversed.get(key) ?? 0) + row.units);
        }
        return {
            period: period.echo,
            productId,
            ...(sold.title === undefined ? {} : { title: sold.title }),
            buckets: period.bucketStarts.map((start) => ({
                start: start.toISOString(),
                unitsOrdered: ordered.get(start.toISOString()) ?? 0,
                unitsReversed: reversed.get(start.toISOString()) ?? 0
            }))
        };
    });

/**
 * Payments that took money, by method and provider.
 * @param period - the resolved period
 */
export const getPaymentMix = (period: Period): Promise<WithoutLimits<PaymentMix>> =>
    paymentService.methodMix(period.window).then((rows) => ({
        period: period.echo,
        rows: rows.map((row) => ({
            method: row.method,
            provider: row.provider,
            currency: row.currency,
            payments: row.payments,
            amount: toDecimalString(row.amount, row.currency)
        }))
    }));

/**
 * The three rates: cancellation (a cohort), returns, refunds.
 * @param period - the resolved period
 */
export const getOperationsStats = (period: Period): Promise<WithoutLimits<OperationsStats>> =>
    Promise.all([
        orderService.cancellationCohort(period.window),
        orderService.paidBuckets(period.window),
        returnService.returnedBuckets(period.window),
        invoicingService.moneyBuckets(period.window)
    ]).then(([cohort, paid, returned, money]) => {
        const unitsOrdered = paid.reduce((sum, row) => sum + row.units, 0);
        const unitsReturned = returned.reduce((sum, row) => sum + row.units, 0);
        const currencies = [...new Set(money.map((row) => row.currency))].toSorted();
        return {
            period: period.echo,
            cancellation: { ...cohort, rate: rateOf(cohort.canceled, cohort.placed) },
            returns: { unitsOrdered, unitsReturned, rate: rateOf(unitsReturned, unitsOrdered) },
            refunds: currencies.map((currency) => {
                const rows = money.filter((row) => row.currency === currency);
                const invoiced = addMoney(...rows.map((row) => row.invoiced.gross));
                const credited = addMoney(...rows.map((row) => row.credited.gross));
                return {
                    currency,
                    invoiced: toDecimalString(invoiced, currency),
                    credited: toDecimalString(credited, currency),
                    rate: rateOf(credited, invoiced)
                };
            })
        };
    });

/**
 * New and returning customers, by account.
 * @param period - the resolved period
 */
export const getCustomerStats = (period: Period): Promise<WithoutLimits<CustomerStats>> =>
    orderService.customerCounts(period.window).then(({ customers, newCustomers }) => ({
        period: period.echo,
        customers,
        newCustomers,
        returningCustomers: customers - newCustomers,
        returningRate: rateOf(customers - newCustomers, customers)
    }));

/** What is waiting right now: transfers owed and paid orders not yet shipped. */
export const getPipelineStats = (): Promise<PipelineStats> =>
    orderService.pipeline().then((snapshot) => ({
        paidNotShipped: snapshot.paidNotShipped,
        awaitingTransfers: snapshot.awaitingTransfers.map((row) => ({
            currency: row.currency,
            count: row.count,
            amount: toDecimalString(row.amount, row.currency),
            ...(row.nearestPayBy ? { nearestPayBy: row.nearestPayBy.toISOString() } : {})
        }))
    }));
