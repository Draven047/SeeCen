// Period-over-period numbers for the Hub's business section.

import { getHubMetrics, isValidOrder, orderValue, type HubOrder, type HubPeriod } from './hubMetrics';

export type PulseMetric = 'value' | 'orders' | 'average' | 'customers';

export interface SeriesPoint {
  label: string;
  fullLabel: string;
  value: number;
  orders: number;
  customers: number;
  average: number;
  prevValue: number | null;
  prevOrders: number | null;
  prevCustomers: number | null;
  prevAverage: number | null;
}

const change = (current: number, previous: number | null) => (previous && previous > 0 ? (current - previous) / previous * 100 : null);

export function periodComparison(orders: HubOrder[], period: HubPeriod, now: Date) {
  const current = getHubMetrics(orders, period, now);
  let previous: ReturnType<typeof getHubMetrics> | null = null;
  if (period !== 'all') {
    const end = new Date(now);
    if (period === 'today') end.setDate(end.getDate() - 1);
    else {
      end.setHours(0, 0, 0, 0);
      end.setDate(end.getDate() - (period === '7d' ? 6 : 29));
      end.setMilliseconds(-1);
    }
    previous = getHubMetrics(orders, period, end);
  }
  const series: SeriesPoint[] = current.trend.map((point, index) => {
    const before = previous?.trend[index];
    return {
      label: point.label,
      fullLabel: point.fullLabel,
      value: point.value,
      orders: point.orders,
      customers: point.customers,
      average: point.orders ? point.value / point.orders : 0,
      prevValue: before ? before.value : null,
      prevOrders: before ? before.orders : null,
      prevCustomers: before ? before.customers : null,
      prevAverage: before ? (before.orders ? before.value / before.orders : 0) : null,
    };
  });
  return {
    current,
    previous,
    series,
    totals: { value: current.total, orders: current.count, average: current.average, customers: current.customers },
    deltas: {
      value: change(current.total, previous?.total ?? null),
      orders: change(current.count, previous?.count ?? null),
      average: change(current.average, previous?.average ?? null),
      customers: change(current.customers, previous?.customers ?? null),
    } as Record<PulseMetric, number | null>,
  };
}

const FAILED = new Set(['failed_delivery', 'rto', 'rto_initiated', 'returned']);
const DELIVERED = new Set(['delivered', 'fulfilled']);

/** Of the parcels that reached an outcome in the last 30 days, how many came back. */
export function returnToOriginRate(orders: HubOrder[], now: Date) {
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29).getTime();
  let delivered = 0, failed = 0;
  for (const order of orders) {
    if (!isValidOrder(order)) continue;
    const created = new Date(order.created_at || '').getTime();
    if (!Number.isFinite(created) || created < since) continue;
    if (DELIVERED.has(order.fulfillment_status || '')) delivered += 1;
    else if (FAILED.has(order.fulfillment_status || '')) failed += 1;
  }
  const outcomes = delivered + failed;
  return { rate: outcomes ? failed / outcomes * 100 : null, failed, outcomes };
}

export interface ChannelRow { name: string; value: number; share: number; orders: number; failed: number }

export function channelRows(orders: HubOrder[]): ChannelRow[] {
  const map = new Map<string, ChannelRow>();
  let total = 0;
  for (const order of orders) {
    if (!isValidOrder(order)) continue;
    const name = order.channel || 'other';
    const row = map.get(name) || { name, value: 0, share: 0, orders: 0, failed: 0 };
    const value = orderValue(order);
    row.value += value; row.orders += 1; total += value;
    if (FAILED.has(order.fulfillment_status || '')) row.failed += 1;
    map.set(name, row);
  }
  return [...map.values()].sort((a, b) => b.value - a.value).map(row => ({ ...row, share: total > 0 ? row.value / total * 100 : 0 }));
}

export interface ProductRow { id: string; value: number; units: number }

export function productRows(orders: HubOrder[], limit = 5): ProductRow[] {
  const map = new Map<string, ProductRow>();
  for (const order of orders) {
    if (!isValidOrder(order)) continue;
    for (const item of order.order_items || []) {
      if (!item.product_id) continue;
      const row = map.get(item.product_id) || { id: item.product_id, value: 0, units: 0 };
      row.value += Number(item.total_price) || 0;
      row.units += Number(item.quantity) || 0;
      map.set(item.product_id, row);
    }
  }
  return [...map.values()].sort((a, b) => b.value - a.value).slice(0, limit);
}
