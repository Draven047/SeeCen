// The single source of truth for "what needs me now".
// The Hub queue, the daily brief, the alert bar, the bell and the sidebar
// badges all read from buildWorkQueue, so their numbers always agree.

import { buyerHistories, rtoRisk, type BuyerHistory } from './rtoRisk';
import { codAgeDays, codOutstanding, type CodRow } from './cash';

export interface QueueOrder {
  id: string;
  order_number: string | null;
  total: number | string | null;
  status: string | null;
  fulfillment_status: string | null;
  fulfillment_type?: string | null;
  payment_type?: string | null;
  is_voided: boolean | null;
  created_at: string | null;
  sla_deadline: string | null;
  shipped_at?: string | null;
  channel?: string | null;
  customer_id?: string | null;
  shipping_address?: string | null;
  cod_confirmed_at?: string | null;
  customer?: { name: string | null; phone?: string | null } | { name: string | null; phone?: string | null }[] | null;
  order_items?: { product_id: string | null; quantity: number; total_price: number }[];
}

export interface QueueStock {
  id: string;
  product_id?: string | null;
  quantity: number;
  min_stock_level: number | null;
  product?: { name: string; image_urls?: string[] | null } | null;
}

export interface QueueNdr {
  id: string;
  order_id: string;
  reason: string | null;
  attempts: number | null;
  status: string;
  created_at: string | null;
}

export interface QueueReturn {
  id: string;
  order_id?: string | null;
  status: string;
  return_type?: string | null;
  reason?: string | null;
  refund_amount?: number | null;
  created_at: string | null;
}

export interface QueueDispute {
  id: string;
  order_number?: string | null;
  courier?: string | null;
  type: string;
  status: string;
  claimed_amount: number | null;
  opened_at?: string | null;
  created_at?: string | null;
}

export interface WorkspaceSnapshot {
  orders: QueueOrder[];
  stock: QueueStock[];
  ndr: QueueNdr[];
  returns: QueueReturn[];
  cod: CodRow[];
  disputes: QueueDispute[];
}

export type TaskGroup = 'dispatch' | 'deliveries' | 'cash' | 'stock';
export type TaskSeverity = 'critical' | 'warning' | 'normal';
export type TaskKind = 'dispatch' | 'ndr' | 'cod_confirm' | 'cod_late' | 'dispute' | 'stock' | 'return';
export type TaskActionType = 'advance_order' | 'reattempt' | 'confirm_cod' | 'link';

export interface TaskAction {
  type: TaskActionType;
  label: string;
  /** For advance_order: the fulfilment status the order moves to. */
  nextStatus?: string;
}

export interface WorkTask {
  id: string;
  kind: TaskKind;
  group: TaskGroup;
  severity: TaskSeverity;
  score: number;
  /** Short reference shown in mono, e.g. the order number. */
  ref: string | null;
  title: string;
  /** Why it matters, in plain words. */
  reason: string;
  /** Deadline text such as "14h overdue" or "5h left". */
  due: string | null;
  dueAt: number | null;
  amount: number | null;
  href: string;
  action: TaskAction;
  orderId?: string;
  ndrId?: string;
  phone?: string | null;
  customerName?: string | null;
}

export const TASK_GROUPS: { key: TaskGroup; label: string }[] = [
  { key: 'dispatch', label: 'Dispatch' },
  { key: 'deliveries', label: 'Deliveries' },
  { key: 'cash', label: 'Cash' },
  { key: 'stock', label: 'Stock' },
];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Courier partners act on a failed delivery within roughly a day; after that it returns. */
export const NDR_WINDOW_HOURS = 24;
/** Cash older than the weekly remittance cycle is worth chasing. */
export const COD_LATE_DAYS = 8;

export const PRE_DISPATCH = new Set(['new', 'pending', 'unfulfilled', 'accepted', 'picking', 'packed', 'ready']);

const NEXT_STEP: Record<string, { status: string; label: string }> = {
  new: { status: 'accepted', label: 'Accept' },
  pending: { status: 'accepted', label: 'Accept' },
  unfulfilled: { status: 'accepted', label: 'Accept' },
  accepted: { status: 'packed', label: 'Mark packed' },
  picking: { status: 'packed', label: 'Mark packed' },
  packed: { status: 'in_transit', label: 'Hand to courier' },
  ready: { status: 'in_transit', label: 'Hand to courier' },
};

type OrderState = Pick<QueueOrder, 'status' | 'fulfillment_status' | 'is_voided'>;
type RiskFields = OrderState & Pick<QueueOrder, 'payment_type' | 'cod_confirmed_at' | 'total' | 'shipping_address' | 'channel' | 'fulfillment_type'>;

export function isLiveOrder(order: OrderState) {
  return !order.is_voided
    && !['cancelled', 'declined', 'voided'].includes(order.status || '')
    && !['cancelled', 'declined'].includes(order.fulfillment_status || '');
}

export function isAwaitingDispatch(order: OrderState) {
  return isLiveOrder(order) && PRE_DISPATCH.has(order.fulfillment_status || 'new');
}

/**
 * A cash-on-delivery order that should be confirmed with the buyer before it
 * ships. The queue, the Orders "COD to confirm" view and the order page all
 * use this one rule.
 */
export function needsCodConfirmation(order: RiskFields, history?: BuyerHistory) {
  return isAwaitingDispatch(order)
    && order.payment_type === 'cod'
    && !order.cod_confirmed_at
    && rtoRisk(order, history).level !== 'low';
}

/**
 * An order the store still holds whose dispatch promise has passed. Orders
 * waiting on a COD confirmation are listed there instead, so the two views
 * never count the same order twice.
 */
export function isPastDispatch(order: RiskFields & Pick<QueueOrder, 'sla_deadline'>, now = new Date(), history?: BuyerHistory) {
  if (!isAwaitingDispatch(order) || needsCodConfirmation(order, history)) return false;
  const deadline = order.sla_deadline ? new Date(order.sla_deadline).getTime() : NaN;
  return Number.isFinite(deadline) && deadline < now.getTime();
}

/** One low-stock rule for the whole app. */
export function isLowStock(item: { quantity: number; min_stock_level: number | null }) {
  return item.quantity <= 0 || (item.min_stock_level !== null && item.quantity <= item.min_stock_level);
}

export function customerOf(order: QueueOrder) {
  return (Array.isArray(order.customer) ? order.customer[0] : order.customer) || null;
}

/** "14h", "2d 3h", "40m" — always positive. */
export function duration(ms: number) {
  const abs = Math.abs(ms);
  if (abs < HOUR) return `${Math.max(1, Math.round(abs / 60_000))}m`;
  if (abs < DAY) return `${Math.round(abs / HOUR)}h`;
  const days = Math.floor(abs / DAY);
  const hours = Math.round((abs - days * DAY) / HOUR);
  return hours ? `${days}d ${hours}h` : `${days}d`;
}

const amountOf = (value: number | string | null | undefined) => {
  const n = Number(value || 0);
  return Number.isFinite(n) ? n : 0;
};

const BASE: Record<TaskSeverity, number> = { critical: 3000, warning: 2000, normal: 1000 };
/** Urgency inside a severity band: sooner deadlines and bigger sums rank higher. */
function rank(severity: TaskSeverity, hoursToDeadline: number | null, amount: number) {
  const urgency = hoursToDeadline === null ? 0 : Math.max(0, 500 - Math.max(-240, hoursToDeadline) * 4) / 2;
  return BASE[severity] + urgency + Math.min(400, amount / 100);
}

export function buildWorkQueue(snapshot: WorkspaceSnapshot, now = new Date()): WorkTask[] {
  const t = now.getTime();
  const tasks: WorkTask[] = [];
  const ordersById = new Map(snapshot.orders.map(order => [order.id, order]));
  const historyOf = buyerHistories(snapshot.orders);

  // Dispatch: orders the store still has to move, by how close the promise is.
  for (const order of snapshot.orders) {
    if (!isAwaitingDispatch(order)) continue;
    const step = NEXT_STEP[order.fulfillment_status || 'new'];
    if (!step) continue;
    const customer = customerOf(order);
    const total = amountOf(order.total);
    const deadline = order.sla_deadline ? new Date(order.sla_deadline).getTime() : NaN;
    const hoursLeft = Number.isFinite(deadline) ? (deadline - t) / HOUR : null;

    // Risky cash orders need a word with the buyer before they leave the shelf.
    const risk = rtoRisk(order, historyOf(order));
    if (needsCodConfirmation(order, historyOf(order))) {
      const severity: TaskSeverity = risk.level === 'high' ? 'critical' : 'warning';
      tasks.push({
        id: `cod-confirm:${order.id}`, kind: 'cod_confirm', group: 'dispatch', severity,
        score: rank(severity, hoursLeft, total) + 50,
        ref: order.order_number, title: customer?.name || 'Walk-in',
        reason: `${risk.level === 'high' ? 'High' : 'Medium'} return risk · confirm before shipping`,
        due: 'Unconfirmed COD', dueAt: Number.isFinite(deadline) ? deadline : null, amount: total,
        href: `/demo/orders/${order.id}`,
        action: { type: 'confirm_cod', label: 'Confirm on WhatsApp' },
        orderId: order.id, phone: customer?.phone, customerName: customer?.name,
      });
      continue;
    }

    if (hoursLeft === null) continue;
    if (hoursLeft > 24) continue; // on track — nothing to do yet
    const severity: TaskSeverity = hoursLeft < 0 ? 'critical' : hoursLeft <= 6 ? 'warning' : 'normal';
    const stage = order.fulfillment_status === 'packed' || order.fulfillment_status === 'ready' ? 'Packed, waiting for pickup'
      : order.fulfillment_status === 'accepted' || order.fulfillment_status === 'picking' ? 'Accepted, not packed yet'
      : 'New order, not accepted yet';
    tasks.push({
      id: `dispatch:${order.id}`, kind: 'dispatch', group: 'dispatch', severity,
      score: rank(severity, hoursLeft, total),
      ref: order.order_number, title: customer?.name || 'Walk-in', reason: stage,
      due: hoursLeft < 0 ? `${duration(deadline - t)} overdue` : `Dispatch in ${duration(deadline - t)}`,
      dueAt: deadline, amount: total,
      href: `/demo/orders/${order.id}`,
      action: { type: 'advance_order', label: step.label, nextStatus: step.status },
      orderId: order.id, phone: customer?.phone, customerName: customer?.name,
    });
  }

  // Deliveries: a failed attempt can be rescued only while the courier still holds the parcel.
  for (const record of snapshot.ndr) {
    if (record.status !== 'action_required') continue;
    const order = ordersById.get(record.order_id);
    const customer = order ? customerOf(order) : null;
    const raised = new Date(record.created_at || '').getTime();
    const deadline = Number.isFinite(raised) ? raised + NDR_WINDOW_HOURS * HOUR : NaN;
    const hoursLeft = Number.isFinite(deadline) ? (deadline - t) / HOUR : null;
    const severity: TaskSeverity = hoursLeft !== null && hoursLeft <= 8 ? 'critical' : 'warning';
    const total = amountOf(order?.total);
    tasks.push({
      id: `ndr:${record.id}`, kind: 'ndr', group: 'deliveries', severity,
      score: rank(severity, hoursLeft, total),
      ref: order?.order_number || null, title: customer?.name || 'Customer',
      reason: `${record.reason || 'Delivery failed'} · attempt ${record.attempts || 1}`,
      due: hoursLeft === null ? null : hoursLeft <= 0 ? 'Window closed — act now' : `${duration(deadline - t)} left to act`,
      dueAt: Number.isFinite(deadline) ? deadline : null, amount: total,
      href: '/demo/ndr',
      action: { type: 'reattempt', label: 'Reattempt' },
      orderId: order?.id, ndrId: record.id, phone: customer?.phone, customerName: customer?.name,
    });
  }

  // Returns waiting on a decision.
  for (const request of snapshot.returns) {
    if (request.status !== 'pending') continue;
    const order = request.order_id ? ordersById.get(request.order_id) : undefined;
    const customer = order ? customerOf(order) : null;
    const waited = t - new Date(request.created_at || '').getTime();
    const days = Number.isFinite(waited) ? waited / DAY : 0;
    const severity: TaskSeverity = days >= 2 ? 'warning' : 'normal';
    tasks.push({
      id: `return:${request.id}`, kind: 'return', group: 'deliveries', severity,
      score: rank(severity, null, amountOf(request.refund_amount)) + Math.min(100, days * 20),
      ref: order?.order_number || null, title: customer?.name || 'Customer',
      reason: `${request.return_type === 'exchange' ? 'Exchange' : 'Refund'} request · ${request.reason || 'no reason given'}`,
      due: Number.isFinite(waited) ? `Waiting ${duration(waited)}` : null, dueAt: null,
      amount: amountOf(request.refund_amount) || null,
      href: '/demo/returns?status=pending',
      action: { type: 'link', label: 'Review' },
      orderId: order?.id, customerName: customer?.name,
    });
  }

  // Cash: collected by a courier, not yet in the bank, past the weekly cycle.
  const lateByCourier = new Map<string, { amount: number; orders: number; oldest: number }>();
  for (const row of snapshot.cod) {
    const gap = codOutstanding(row);
    if (gap <= 0) continue;
    const days = codAgeDays(row, now);
    if (days < COD_LATE_DAYS) continue;
    const courier = row.courier || 'Courier';
    const entry = lateByCourier.get(courier) || { amount: 0, orders: 0, oldest: 0 };
    entry.amount += gap; entry.orders += 1; entry.oldest = Math.max(entry.oldest, days);
    lateByCourier.set(courier, entry);
  }
  for (const [courier, entry] of lateByCourier) {
    const severity: TaskSeverity = entry.oldest >= 15 ? 'critical' : 'warning';
    tasks.push({
      id: `cod-late:${courier}`, kind: 'cod_late', group: 'cash', severity,
      score: rank(severity, null, entry.amount) + entry.oldest * 5,
      ref: null, title: `COD from ${courier}`,
      reason: `${entry.orders} delivered order${entry.orders === 1 ? '' : 's'} not yet remitted`,
      due: `${entry.oldest} days since delivery`, dueAt: null, amount: entry.amount,
      href: `/demo/finance?tab=cod&courier=${encodeURIComponent(courier)}`,
      action: { type: 'link', label: 'Reconcile' },
    });
  }

  for (const dispute of snapshot.disputes) {
    if (dispute.status !== 'open') continue;
    const opened = t - new Date(dispute.opened_at || dispute.created_at || '').getTime();
    const label = dispute.type === 'weight_dispute' ? 'Weight dispute' : dispute.type === 'damaged' ? 'Damage claim' : dispute.type === 'lost' ? 'Lost parcel claim' : 'Courier dispute';
    tasks.push({
      id: `dispute:${dispute.id}`, kind: 'dispute', group: 'cash', severity: 'normal',
      score: rank('normal', null, amountOf(dispute.claimed_amount)),
      ref: dispute.order_number || null, title: `${label} · ${dispute.courier || 'Courier'}`,
      reason: 'Open with the courier — follow up for credit',
      due: Number.isFinite(opened) ? `Open ${duration(opened)}` : null, dueAt: null,
      amount: amountOf(dispute.claimed_amount) || null,
      href: '/demo/finance?tab=disputes',
      action: { type: 'link', label: 'Follow up' },
    });
  }

  // Stock: how many days are left at the recent selling pace.
  const since = t - 14 * DAY;
  const sold = new Map<string, number>();
  for (const order of snapshot.orders) {
    if (!isLiveOrder(order)) continue;
    const created = new Date(order.created_at || '').getTime();
    if (!Number.isFinite(created) || created < since) continue;
    for (const item of order.order_items || []) {
      if (item.product_id) sold.set(item.product_id, (sold.get(item.product_id) || 0) + (Number(item.quantity) || 0));
    }
  }
  for (const item of snapshot.stock) {
    if (!isLowStock(item)) continue;
    const perDay = (sold.get(item.product_id || '') || 0) / 14;
    const cover = perDay > 0 ? item.quantity / perDay : null;
    const out = item.quantity <= 0;
    const severity: TaskSeverity = out ? 'critical' : cover !== null && cover <= 5 ? 'warning' : 'normal';
    tasks.push({
      id: `stock:${item.id}`, kind: 'stock', group: 'stock', severity,
      score: rank(severity, cover === null ? null : cover * 24, perDay * 500),
      ref: null, title: item.product?.name || 'Inventory item',
      reason: out ? 'Out of stock' : `${item.quantity} left · minimum ${item.min_stock_level ?? 0}`,
      due: out ? (perDay > 0 ? 'Losing sales now' : null) : cover === null ? 'No recent sales' : `About ${Math.max(1, Math.round(cover))} day${Math.round(cover) === 1 ? '' : 's'} of stock`,
      dueAt: null, amount: null,
      href: '/demo/inventory?filter=low',
      action: { type: 'link', label: 'Restock' },
    });
  }

  return tasks.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

export interface QueueSummary {
  total: number;
  critical: number;
  byGroup: Record<TaskGroup, number>;
  byKind: Record<TaskKind, number>;
  overdueDispatch: number;
  moneyAtRisk: number;
}

export function summariseQueue(tasks: WorkTask[]): QueueSummary {
  const byGroup: Record<TaskGroup, number> = { dispatch: 0, deliveries: 0, cash: 0, stock: 0 };
  const byKind: Record<TaskKind, number> = { dispatch: 0, ndr: 0, cod_confirm: 0, cod_late: 0, dispute: 0, stock: 0, return: 0 };
  let critical = 0, overdueDispatch = 0, moneyAtRisk = 0;
  for (const task of tasks) {
    byGroup[task.group] += 1;
    byKind[task.kind] += 1;
    if (task.severity === 'critical') critical += 1;
    if (task.kind === 'dispatch' && task.dueAt !== null && task.due?.includes('overdue')) overdueDispatch += 1;
    if (task.kind === 'ndr' || task.kind === 'cod_confirm' || task.kind === 'cod_late' || task.kind === 'dispute') moneyAtRisk += task.amount || 0;
  }
  return { total: tasks.length, critical, byGroup, byKind, overdueDispatch, moneyAtRisk };
}
