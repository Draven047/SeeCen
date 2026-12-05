import { describe, expect, it } from 'bun:test';
import {
  buildWorkQueue, duration, isAwaitingDispatch, isLowStock, isPastDispatch, needsCodConfirmation, summariseQueue,
  type QueueOrder, type WorkspaceSnapshot,
} from '../src/lib/workQueue';
import type { CodRow } from '../src/lib/cash';

const now = new Date(2026, 11, 5, 12, 0, 0);
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(now.getTime() - ms).toISOString();
const ahead = (ms: number) => new Date(now.getTime() + ms).toISOString();

function order(overrides: Partial<QueueOrder> = {}): QueueOrder {
  return {
    id: 'o', order_number: 'SC-1', total: 1500, status: 'pending', fulfillment_status: 'accepted', fulfillment_type: 'self_ship',
    payment_type: 'prepaid', is_voided: false, created_at: ago(DAY), sla_deadline: ahead(5 * HOUR), channel: 'website',
    customer_id: null, shipping_address: 'Flat 4, Hauz Khas Village, New Delhi 110016', cod_confirmed_at: null,
    customer: { name: 'Nisha Iyer', phone: '+91 90000 10003' }, order_items: [], ...overrides,
  };
}

function snapshot(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return { orders: [], stock: [], ndr: [], returns: [], cod: [], disputes: [], ...overrides };
}

function cod(overrides: Partial<CodRow> = {}): CodRow {
  return { id: 'c', courier: 'Delhivery Demo', expected_amount: 1000, collected_amount: 0, status: 'pending', delivered_at: ago(9 * DAY), ...overrides };
}

describe('work queue: dispatch', () => {
  it('ranks overdue above due-soon above due-later, and leaves on-track orders out', () => {
    const tasks = buildWorkQueue(snapshot({ orders: [
      order({ id: 'later', order_number: 'SC-3', sla_deadline: ahead(20 * HOUR) }),
      order({ id: 'soon', order_number: 'SC-2', sla_deadline: ahead(3 * HOUR) }),
      order({ id: 'late', order_number: 'SC-1', sla_deadline: ago(14 * HOUR) }),
      order({ id: 'fine', order_number: 'SC-4', sla_deadline: ahead(40 * HOUR) }),
    ] }), now);
    expect(tasks.map(task => task.orderId)).toEqual(['late', 'soon', 'later']);
    expect(tasks.map(task => task.severity)).toEqual(['critical', 'warning', 'normal']);
    expect(tasks[0].due).toBe('14h overdue');
    expect(tasks[1].due).toBe('Dispatch in 3h');
    expect(tasks.every(task => task.kind === 'dispatch' && task.group === 'dispatch')).toBe(true);
    for (let i = 1; i < tasks.length; i++) expect(tasks[i - 1].score).toBeGreaterThanOrEqual(tasks[i].score);
  });

  it('offers the next step for the stage the order is in', () => {
    const tasks = buildWorkQueue(snapshot({ orders: [
      order({ id: 'a', fulfillment_status: 'new' }),
      order({ id: 'b', fulfillment_status: 'accepted' }),
      order({ id: 'c', fulfillment_status: 'packed' }),
    ] }), now);
    const byId = Object.fromEntries(tasks.map(task => [task.orderId, task.action]));
    expect(byId.a).toEqual({ type: 'advance_order', label: 'Accept', nextStatus: 'accepted' });
    expect(byId.b).toEqual({ type: 'advance_order', label: 'Mark packed', nextStatus: 'packed' });
    expect(byId.c).toEqual({ type: 'advance_order', label: 'Hand to courier', nextStatus: 'in_transit' });
  });

  it('never lists parcels already with the courier, cancelled or voided orders', () => {
    const tasks = buildWorkQueue(snapshot({ orders: [
      order({ id: 'transit', fulfillment_status: 'in_transit', sla_deadline: ago(3 * DAY) }),
      order({ id: 'handover', fulfillment_status: 'handover', sla_deadline: ago(DAY) }),
      order({ id: 'delivered', fulfillment_status: 'delivered', sla_deadline: ago(DAY) }),
      order({ id: 'cancelled', fulfillment_status: 'cancelled', sla_deadline: ago(DAY) }),
      order({ id: 'voided', is_voided: true, sla_deadline: ago(DAY) }),
    ] }), now);
    expect(tasks).toEqual([]);
    expect(isAwaitingDispatch(order({ fulfillment_status: 'in_transit' }))).toBe(false);
    expect(isAwaitingDispatch(order({ fulfillment_status: 'packed' }))).toBe(true);
  });

  it('asks for a COD confirmation instead of a dispatch step while the order is risky and unconfirmed', () => {
    const risky = order({ id: 'cod', payment_type: 'cod', total: 6180, channel: 'instagram', sla_deadline: ago(2 * HOUR) });
    const [task] = buildWorkQueue(snapshot({ orders: [risky] }), now);
    expect(task.kind).toBe('cod_confirm');
    expect(task.group).toBe('dispatch');
    expect(task.severity).toBe('critical');
    expect(task.action.type).toBe('confirm_cod');
    expect(needsCodConfirmation(risky)).toBe(true);
    expect(isPastDispatch(risky, now)).toBe(false);

    const confirmed = { ...risky, cod_confirmed_at: ago(HOUR) };
    const [next] = buildWorkQueue(snapshot({ orders: [confirmed] }), now);
    expect(next.kind).toBe('dispatch');
    expect(needsCodConfirmation(confirmed)).toBe(false);
    expect(isPastDispatch(confirmed, now)).toBe(true);
  });

  it('treats a prepaid order past its promise as past dispatch, and one still in time as not', () => {
    expect(isPastDispatch(order({ sla_deadline: ago(HOUR) }), now)).toBe(true);
    expect(isPastDispatch(order({ sla_deadline: ahead(HOUR) }), now)).toBe(false);
    expect(isPastDispatch(order({ sla_deadline: null }), now)).toBe(false);
    expect(isPastDispatch(order({ fulfillment_status: 'in_transit', sla_deadline: ago(DAY) }), now)).toBe(false);
  });
});

describe('work queue: deliveries', () => {
  const orders = [order({ id: 'o1', order_number: 'SC-9', fulfillment_status: 'failed_delivery', total: 4480 })];

  it('counts down the 24-hour rescue window', () => {
    const tasks = buildWorkQueue(snapshot({ orders, ndr: [
      { id: 'n1', order_id: 'o1', reason: 'Customer unavailable at address', attempts: 1, status: 'action_required', created_at: ago(13 * HOUR) },
      { id: 'n2', order_id: 'o1', reason: 'Customer refused delivery', attempts: 2, status: 'action_required', created_at: ago(20 * HOUR) },
      { id: 'n3', order_id: 'o1', reason: null, attempts: null, status: 'action_required', created_at: ago(30 * HOUR) },
      { id: 'n4', order_id: 'o1', reason: 'Phone unreachable', attempts: 1, status: 'reattempt_scheduled', created_at: ago(2 * HOUR) },
    ] }), now);
    const byId = Object.fromEntries(tasks.map(task => [task.ndrId, task]));
    expect(Object.keys(byId).sort()).toEqual(['n1', 'n2', 'n3']);
    expect(byId.n1.due).toBe('11h left to act');
    expect(byId.n1.severity).toBe('warning');
    expect(byId.n1.reason).toBe('Customer unavailable at address · attempt 1');
    expect(byId.n2.due).toBe('4h left to act');
    expect(byId.n2.severity).toBe('critical');
    expect(byId.n3.due).toBe('Window closed — act now');
    expect(byId.n3.reason).toBe('Delivery failed · attempt 1');
    expect(tasks.every(task => task.group === 'deliveries' && task.href === '/demo/ndr' && task.action.type === 'reattempt')).toBe(true);
    // the parcel closest to being lost comes first
    expect(tasks.map(task => task.ndrId)).toEqual(['n3', 'n2', 'n1']);
  });

  it('lists only returns still waiting on a decision', () => {
    const tasks = buildWorkQueue(snapshot({ orders, returns: [
      { id: 'r1', order_id: 'o1', status: 'pending', return_type: 'exchange', reason: 'Size exchange requested', refund_amount: 1890, created_at: ago(3 * DAY) },
      { id: 'r2', order_id: 'o1', status: 'approved', return_type: 'refund', reason: 'Changed mind', refund_amount: 500, created_at: ago(DAY) },
    ] }), now);
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ kind: 'return', group: 'deliveries', severity: 'warning', href: '/demo/returns?status=pending', amount: 1890, due: 'Waiting 3d' });
    expect(tasks[0].reason).toBe('Exchange request · Size exchange requested');
  });
});

describe('work queue: cash', () => {
  it('groups late COD by courier and ignores cash still inside the weekly cycle', () => {
    const tasks = buildWorkQueue(snapshot({ cod: [
      cod({ id: 'a', courier: 'Shiprocket Demo', expected_amount: 5000, delivered_at: ago(9 * DAY) }),
      cod({ id: 'b', courier: 'Shiprocket Demo', expected_amount: 8381, delivered_at: ago(16 * DAY) }),
      cod({ id: 'c', courier: 'Shiprocket Demo', expected_amount: 900, delivered_at: ago(3 * DAY) }),
      cod({ id: 'd', courier: 'BlueDart Demo', expected_amount: 2000, delivered_at: ago(10 * DAY) }),
      cod({ id: 'e', courier: 'BlueDart Demo', expected_amount: 700, collected_amount: 700, status: 'reconciled', delivered_at: ago(20 * DAY) }),
      cod({ id: 'f', courier: 'Delhivery Demo', expected_amount: 1200, delivered_at: ago(7 * DAY) }),
    ] }), now);
    expect(tasks.map(task => task.id)).toEqual(['cod-late:Shiprocket Demo', 'cod-late:BlueDart Demo']);
    expect(tasks[0]).toMatchObject({ kind: 'cod_late', group: 'cash', severity: 'critical', amount: 13381, due: '16 days since delivery', reason: '2 delivered orders not yet remitted' });
    expect(tasks[0].href).toBe('/demo/finance?tab=cod&courier=Shiprocket%20Demo');
    expect(tasks[1]).toMatchObject({ severity: 'warning', amount: 2000, reason: '1 delivered order not yet remitted' });
  });

  it('lists open courier disputes only', () => {
    const tasks = buildWorkQueue(snapshot({ disputes: [
      { id: 'd1', order_number: 'SC-1006', courier: 'Shiprocket Demo', type: 'weight_dispute', status: 'open', claimed_amount: 120, opened_at: ago(4 * DAY) },
      { id: 'd2', order_number: 'SC-1008', courier: 'BlueDart Demo', type: 'weight_dispute', status: 'won', claimed_amount: 90, opened_at: ago(2 * DAY) },
    ] }), now);
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({ kind: 'dispute', group: 'cash', title: 'Weight dispute · Shiprocket Demo', amount: 120, due: 'Open 4d', href: '/demo/finance?tab=disputes' });
  });
});

describe('work queue: stock', () => {
  it('uses one low-stock rule: sold out, or at or below the minimum', () => {
    expect(isLowStock({ quantity: 0, min_stock_level: null })).toBe(true);
    expect(isLowStock({ quantity: -1, min_stock_level: 5 })).toBe(true);
    expect(isLowStock({ quantity: 5, min_stock_level: 5 })).toBe(true);
    expect(isLowStock({ quantity: 6, min_stock_level: 5 })).toBe(false);
    expect(isLowStock({ quantity: 3, min_stock_level: null })).toBe(false);
  });

  it('turns the recent selling pace into days of stock left', () => {
    const sold = order({ id: 's', fulfillment_status: 'delivered', created_at: ago(2 * DAY), order_items: [{ product_id: 'p1', quantity: 14, total_price: 1000 }] });
    const tasks = buildWorkQueue(snapshot({ orders: [sold], stock: [
      { id: 'i1', product_id: 'p1', quantity: 4, min_stock_level: 7, product: { name: 'Everyday Court Sneaker' } },
      { id: 'i2', product_id: 'p2', quantity: 0, min_stock_level: 8, product: { name: 'Weekend Canvas Tote' } },
      { id: 'i3', product_id: 'p3', quantity: 2, min_stock_level: 5, product: { name: 'Silk Print Scarf' } },
      { id: 'i4', product_id: 'p4', quantity: 30, min_stock_level: 5, product: { name: 'Merino Knit Sweater' } },
    ] }), now);
    const byId = Object.fromEntries(tasks.map(task => [task.id, task]));
    expect(Object.keys(byId).sort()).toEqual(['stock:i1', 'stock:i2', 'stock:i3']);
    expect(byId['stock:i1']).toMatchObject({ severity: 'warning', reason: '4 left · minimum 7', due: 'About 4 days of stock' });
    expect(byId['stock:i2']).toMatchObject({ severity: 'critical', reason: 'Out of stock', due: null });
    expect(byId['stock:i3']).toMatchObject({ severity: 'normal', due: 'No recent sales' });
    expect(tasks.every(task => task.group === 'stock' && task.href === '/demo/inventory?filter=low')).toBe(true);
  });
});

describe('work queue: summary', () => {
  it('counts tasks by group and kind and totals the money at risk', () => {
    const tasks = buildWorkQueue(snapshot({
      orders: [
        order({ id: 'late', sla_deadline: ago(2 * HOUR) }),
        order({ id: 'soon', sla_deadline: ahead(2 * HOUR) }),
        order({ id: 'cod', payment_type: 'cod', total: 6000, channel: 'instagram' }),
        order({ id: 'failed', fulfillment_status: 'failed_delivery', total: 4480 }),
      ],
      ndr: [{ id: 'n1', order_id: 'failed', reason: 'Phone unreachable', attempts: 1, status: 'action_required', created_at: ago(5 * HOUR) }],
      returns: [{ id: 'r1', order_id: 'failed', status: 'pending', return_type: 'refund', reason: 'Changed mind', refund_amount: 500, created_at: ago(DAY) }],
      cod: [cod({ expected_amount: 3000, delivered_at: ago(12 * DAY) })],
      disputes: [{ id: 'd1', type: 'damaged', status: 'open', claimed_amount: 200, opened_at: ago(DAY) }],
      stock: [{ id: 'i1', product_id: 'p1', quantity: 0, min_stock_level: 5 }],
    }), now);
    const summary = summariseQueue(tasks);
    expect(summary.total).toBe(8);
    expect(summary.byGroup).toEqual({ dispatch: 3, deliveries: 2, cash: 2, stock: 1 });
    expect(summary.byKind).toEqual({ dispatch: 2, ndr: 1, cod_confirm: 1, cod_late: 1, dispute: 1, stock: 1, return: 1 });
    expect(summary.overdueDispatch).toBe(1);
    expect(summary.critical).toBe(tasks.filter(task => task.severity === 'critical').length);
    // failed delivery + COD awaiting confirmation + late COD + dispute; returns and stock are not cash at risk
    expect(summary.moneyAtRisk).toBe(4480 + 6000 + 3000 + 200);
  });

  it('is empty for an empty store', () => {
    expect(buildWorkQueue(snapshot(), now)).toEqual([]);
    expect(summariseQueue([])).toMatchObject({ total: 0, critical: 0, overdueDispatch: 0, moneyAtRisk: 0 });
  });
});

describe('duration', () => {
  it('reads as minutes, hours, then days and hours', () => {
    expect(duration(20_000)).toBe('1m');
    expect(duration(40 * 60_000)).toBe('40m');
    expect(duration(11 * HOUR)).toBe('11h');
    expect(duration(-14 * HOUR)).toBe('14h');
    expect(duration(2 * DAY)).toBe('2d');
    expect(duration(2 * DAY + 3 * HOUR)).toBe('2d 3h');
  });
});
